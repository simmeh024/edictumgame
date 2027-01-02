/* ───────── the canvases: drag, pinch, ctrl + scroll, hover and select ───────── */
let spRO=null;
function spInit(){
  if(S.view==='space')spnDrawn();const cvs=document.querySelectorAll('canvas.sp-cv');if(!cvs.length)return;
  if(!spRO&&window.ResizeObserver)spRO=new ResizeObserver(es=>es.forEach(e=>spSched(e.target)));
  cvs.forEach(cv=>{if(!cv._spb){cv._spb=1;spBind(cv);if(spRO)spRO.observe(cv);}spDraw(cv);});
}
initMaps=(f=>function(){const r=f.apply(this,arguments);try{spInit();}catch(e){}return r;})(initMaps);
function spPos(cv,e){const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
function spCellFrom(cv,x,y){const B=SPB[cv.dataset.body],v=spViewOf(cv),s=spScale(cv,v);return spCellAt(B,v.cx+(x-cv.clientWidth/2)/s,v.cy+(y-cv.clientHeight/2)/s);}
function spZoomAt(cv,x,y,f){const v=spViewOf(cv),s=spScale(cv,v),w=cv.clientWidth,h=cv.clientHeight,wx=v.cx+(x-w/2)/s,wy=v.cy+(y-h/2)/s;v.z=clamp(v.z*f,1,SP_MAXZ);const s2=spScale(cv,v);v.cx=wx-(x-w/2)/s2;v.cy=wy-(y-h/2)/s2;spMoved(cv);}
/* the map moves: names are ready pictures until MAP_SETTLE after the last movement (spLabels), when it is drawn once more;
   and page draws and the clock's work wait (mapBusy, mapMoveIn) */
function spMoved(cv){(cv._mm||(cv._mm={on:false})).at=performance.now();cv._mvg=1;clearTimeout(cv._mvt);cv._mvt=setTimeout(()=>{cv._mvg=0;if(cv.isConnected)spSched(cv);},MAP_SETTLE);spSched(cv);}
/* The outline of the tile under the mouse, on a small canvas of its own that goes from tile to tile: the map itself is not
   drawn again for it. Asked for at every move of the mouse to another tile, and at the end of every picture of the map.
   While the map zooms it is stretched, and painted again when the map rests */
function spHover(cv){
  const k=cv._sp,c=+(cv.dataset.hover||-1),B=SPB[cv.dataset.body];let q=cv._hv;
  if(!k||!(c>=0)||cv.dataset.mode==='teaser'||!mcChartCv(cv)&&S.spSel&&S.spSel.b===B.id&&S.spSel.c===c){if(q)q.hidden=true;return;}
  if(!q||q.previousElementSibling!==cv){if(q)q.remove();q=cv._hv=document.createElement('canvas');q.className='sp-hv';q.setAttribute('aria-hidden','true');cv.after(q);}
  const dpr=Math.min(2,window.devicePixelRatio||1),R=HEX_R*k.s,ink=spPal().ink;let W=Math.ceil((HEX_W*k.s+6)*dpr),H=Math.ceil((2*R+6)*dpr),f=1;const key=W+'|'+H+'|'+R+'|'+ink+'|'+dpr;
  if(q._k!==key&&q._k&&cv._mvg){f=R/q._R;W=q.width*f;H=q.height*f;}
  else if(q._k!==key){q._k=key;q._R=R;q.width=W;q.height=H;q.style.width=W/dpr+'px';q.style.height=H/dpr+'px';const g=q.getContext('2d');g.setTransform(dpr*k.s,0,0,dpr*k.s,W/2,H/2);g.beginPath();g.moveTo(HCX[0]*HEX_R,HCY[0]*HEX_R);for(let i=1;i<6;i++)g.lineTo(HCX[i]*HEX_R,HCY[i]*HEX_R);g.closePath();g.lineJoin='round';g.lineWidth=1.6/k.s;g.strokeStyle=ink;g.stroke();}
  const at=(v,n)=>Math.round(v*dpr-n/2)/dpr;q.style.transform=`translate(${at(spX(B,c)*k.s+k.ox,W)}px,${at(spY(B,c)*k.s+k.oy,H)}px)`+(f===1?'':` scale(${f})`);q.hidden=false;
}
function spBind(cv){
  const pts=new Map(),tipOf=()=>cv.parentElement&&cv.parentElement.querySelector('.map-tip');let tip=tipOf(),moved=0,pinch=0;const teaser=cv.dataset.mode==='teaser';
  /* once a frame, for the last place of the mouse, which reports more often; as on the World map (bindMap) */
  let hovE=null,hovQ=0;const hovGo=()=>{hovQ=0;const e=hovE;hovE=null;if(!e||pts.size||!cv.isConnected)return;const [x,y]=spPos(cv,e),c=spCellFrom(cv,x,y);if(+cv.dataset.hover!==c){cv.dataset.hover=String(c);spHover(cv);}passKept(spTip,null,[cv,c,e,tip=tipOf()]);};
  const spread=()=>{const a=[...pts.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);};
  cv.addEventListener('pointerdown',e=>{const hn=cv.parentElement.querySelector('.map-hint');if(hn)hn.remove();try{cv.setPointerCapture(e.pointerId);}catch(_){}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;if(pts.size===2)pinch=spread();cv.classList.add('dragging');});
  cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);
    if(!p){if(teaser||pts.size)return;hovE=e;if(!hovQ)hovQ=requestAnimationFrame(hovGo);return;}
    const v=spViewOf(cv);if(pts.size===1){const s=spScale(cv,v),dx=e.clientX-p.x,dy=e.clientY-p.y;moved+=Math.abs(dx)+Math.abs(dy);v.cx-=dx/s;v.cy-=dy/s;p.x=e.clientX;p.y=e.clientY;if(moved>4&&(tip=tipOf()))tip.hidden=true;if(moved>3){cv._drag=1;cv._pt=performance.now();spMoved(cv);}}
    else if(pts.size===2){cv._drag=1;cv._pt=performance.now();p.x=e.clientX;p.y=e.clientY;const d=spread(),a=[...pts.values()];if(pinch>0){const r=cv.getBoundingClientRect();spZoomAt(cv,(a[0].x+a[1].x)/2-r.left,(a[0].y+a[1].y)/2-r.top,d/pinch);}pinch=d;moved+=10;}});
  const end=e=>{const had=pts.delete(e.pointerId);if(pts.size<2)pinch=0;if(!pts.size)cv.classList.remove('dragging');if(e.pointerType!=='mouse'){if(tip=tipOf())tip.hidden=true;cv.dataset.hover='-1';spHover(cv);}
    if(had&&e.type==='pointerup'&&moved<6&&!teaser){const [x,y]=spPos(cv,e);spClick(cv,spCellFrom(cv,x,y));}if(!pts.size){cv._drag=0;mapRenderFree();}};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  cv.addEventListener('pointerleave',()=>{if(pts.size)return;hovE=null;cv.dataset.hover='-1';if(tip=tipOf())tip.hidden=true;spHover(cv);});
  /* in full screen there is no page to scroll, so the wheel zooms by itself (a mouse's wheel sends larger steps than a touchpad's pinch) */
  cv.addEventListener('wheel',e=>{const ctrl=e.ctrlKey||e.metaKey;if(!ctrl&&!cv.parentElement.classList.contains('is-full'))return;e.preventDefault();const [x,y]=spPos(cv,e),dy=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);spZoomAt(cv,x,y,Math.exp(-clamp(dy,-240,240)*(ctrl?0.005:0.0022)));},{passive:false});
  const mini=cv.parentElement.querySelector('canvas.sp-mini');
  if(mini){let down=false;const mv=e=>{const k=mini._k;if(!k)return;const r=mini.getBoundingClientRect(),v=spViewOf(cv);v.cx=(e.clientX-r.left-k.ox)/k.k;v.cy=(e.clientY-r.top-k.oy)/k.k;spMoved(cv);};
    mini.addEventListener('pointerdown',e=>{down=true;try{mini.setPointerCapture(e.pointerId);}catch(_){}mv(e);e.stopPropagation();});mini.addEventListener('pointermove',e=>{if(down)mv(e);});mini.addEventListener('pointerup',()=>{down=false;});mini.addEventListener('pointercancel',()=>{down=false;});}
}
function spTip(cv,c,e,tip){
  if(!tip)return;if(c<0){tip.hidden=true;return;}const B=SPB[cv.dataset.body],W=spWorld(B),o=W.own[c],O=o>=0?W.cols[o]:null,lm=(spLandmarks(B),B.lmAt.get(c)),now=Date.now();
  const me=W.byId[myId()],cl=me&&me.ok&&o<0&&passGet('sppt',B.id,()=>spPoints(me.colony,0,spNbBonus(B,me)))>0&&[0,1,2,3,4,5].some(d=>{const nb=spNb(B,c,d);return nb>=0&&W.own[nb]===me.i;});
  const head=O?(O.me?(O.op?'Your outpost':'Your colony'):O.name)+(O.op?(O.me?'':' · outpost'):O.colony.nm?' · '+O.colony.nm:''):spTName(B,c);
  const bits=[O?spTName(B,c):null,spWhere(B,c),lm?lm.txt:null,cl?'Claimable':null,B.id==='moon'&&spNight(B,c,now)?'Lunar night':null,B.id==='mars'&&spStormAt(B,c,now)?'Dust storm overhead':null];
  const bl=O&&O.colony.blds.find(b=>b.c===c);if(bl)bits.push(SP_BLDS[B.id][bl.k].n+(bl.d>now?' (building)':''));
  mapShowTip(cv,e,tip,head,bits.filter(Boolean).join(' · '));
}
function spClick(cv,c){const B=SPB[cv.dataset.body];S.spSel=c>=0?{b:B.id,c}:null;S.spMsg='';S.spDm=null;spRefreshPanel();spSched(cv);
  if(!S.mapFs&&window.innerWidth<=1100&&window.innerWidth>=960&&c>=0){const pn=document.getElementById('sp-tile')||document.getElementById('sp-panel');if(pn){const r=pn.getBoundingClientRect();if(r.top>window.innerHeight*0.72)window.scrollBy({top:r.top-window.innerHeight*0.45,behavior:'smooth'});}}}
/* the map is drawn for it here: a page draw that changes nothing on the page leaves the maps as they are */
function spGoto(B,c,z){if(!S.spV)S.spV={};S.spV[B.id]={z:z||14,cx:spX(B,c),cy:spY(B,c)};spRedraw();}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(!/^sp-/.test(a))return;const B=spBodyNow(),cv=document.querySelector('canvas.sp-cv:not([data-mode])');
  if(a==='sp-tab'){S.spBody=el.dataset.b;S.spSel=null;S.spMsg='';render();return;}
  if(a==='sp-zoom'&&cv){spZoomAt(cv,cv.clientWidth/2,cv.clientHeight/2,+el.dataset.d>0?1.6:1/1.6);return;}
  if(a==='sp-fit'&&cv){const v=spViewOf(cv);v.z=1;v.cx=B.W/2;v.cy=B.H/2;spSched(cv);return;}
  if(a==='sp-me'){const col=spMyCol(B);if(col&&cv){spGoto(B,col.c,10);spSched(cv);}return;}
  if(a==='sp-goto'){const W=spWorld(B),C=W.byId[el.dataset.id];if(C){try{spSubSet(B.id,'map');if(B.id==='moon')spLayerSet('cols');}catch(e){}spGoto(B,C.c,10);S.spSel={b:B.id,c:C.c};if(cv){spSched(cv);spRefreshPanel();cv.scrollIntoView({block:'nearest',behavior:'smooth'});}else render();}return;}
  if(a==='sp-land'&&S.spSel){spLand(B,S.spSel.c);return;}
  if(a==='sp-claim'&&S.spSel){if(spClaim(B,[S.spSel.c]))render();return;}
  if(a==='sp-auto'){if(spAutoClaim(B))render();return;}
  if(a==='sp-build'&&S.spSel){if(spBuild(B,S.spSel.c,el.dataset.k))render();return;}
  if(a==='sp-ren'){S.spRen=B.id;spRefreshPanel();const i=document.getElementById('sp-ren-in');if(i)i.focus();return;}
  if(a==='sp-visit-show'){S.spBody=el.dataset.b;const BB=SPB[el.dataset.b],W=spWorld(BB),C=W.byId[el.dataset.id];if(C)spGoto(BB,C.c,10);try{spSubSet(BB.id,'map');if(BB.id==='moon')spLayerSet('cols');}catch(e){}go('space');return;}
});
document.addEventListener('submit',e=>{const f=e.target.closest('form.sp-ren');if(!f)return;e.preventDefault();const i=f.querySelector('input');const B=spBodyNow();S.spRen=null;spRename(B,i?i.value:'');render();});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='sp-q'){S.spQ=e.target.value;const r=document.getElementById('sp-qr');if(r)r.innerHTML=spFindRes(spBodyNow());}});

/* the clock: completions and milestones are saved as they happen; the page keeps itself fresh */
function spDue(n,now){if(!n||!n.sp)return false;for(const id of ['moon','mars']){const col=spColony(SPB[id],n.sp[id],n.sp.tf);if(!col)continue;if(col.blds.some(b=>(b.d>col.pa&&b.d<=now)||(b.u&&b.u.some(x=>x.d>col.pa&&x.d<=now))))return true;if(col.mv&&col.mv.a>col.pa&&col.mv.a<=now)return true;const P=spPop(col,now);if(SP_MILES.some((x,i)=>P>=x&&!(col.o.ml&&col.o.ml[i])))return true;}return false;}
tick=(f=>function(){try{const n=S.nation,now=Date.now();if(n&&n.sp&&spDue(n,now)){const done=[];for(const id of ['moon','mars']){const col=spColony(SPB[id],n.sp[id],n.sp.tf);if(col)for(const b of col.blds)if(b.d>col.pa&&b.d<=now)done.push(SP_BLDS[id][b.k].n+' on '+SPB[id].nm);}commit(clone(n));if(done.length)setTimeout(()=>toast('Completed: '+list(done)+'.'),0);if(S.view==='space'){render();return;}}}catch(e){}return f.apply(this,arguments);})(tick);
setInterval(()=>{if(S.view!=='space'||document.hidden)return;const now=Date.now();
  if(spnDue(now)){render();return;}
  document.querySelectorAll('[data-live="sp-pop"]').forEach(el=>{const col=spMyCol(SPB[el.dataset.b]);if(col)el.textContent=spPeople(spPop(col,now));});
  document.querySelectorAll('[data-live="sp-bar"]').forEach(el=>{const a=+el.dataset.s,b=+el.dataset.d;el.style.width=clamp((now-a)/(b-a)*100,0,100).toFixed(1)+'%';});
  if(now-(SP.lastRd||0)>10000){SP.lastRd=now;spRedraw();}
},2000);

/* ───────── the bell, the Region page, the Dispatch, How to play, the Nation and visit pages, honours ───────── */
function spOwnEvents(n,now,since,me){
  const out=[];if(!n||!n.sp)return out;const nm=n.name;
  for(const id of ['moon','mars']){const B=SPB[id],col=spColony(B,n.sp[id],n.sp.tf);if(!col)continue;
    const lt=col.o.ld||col.t;if(lt>=since)out.push({t:lt,k:'land',b:id,txt:me?`Your settlers have landed on ${B.nm}, ${spWhere(B,col.c)}.`:`${nm} landed a colony on ${B.nm}, ${spWhere(B,col.c)}.`});
    (col.o.ml||[]).forEach((t,i)=>{if(t&&t>=since&&t<=now)out.push({t,k:'mile'+i,b:id,txt:me?`${fmtPopShort(SP_MILES[i])} people now live in your colony on ${B.nm}.${id==='moon'&&i===2?' You may build a Starport.':''}`:`The colony of ${nm} on ${B.nm} has reached ${fmtPopShort(SP_MILES[i])} people.`});});
    /* a move: the convoy leaving (news for everyone) and arriving (the owner's bell) */
    if(col.mv){const m=col.mv;if(m.t>=since&&m.t<=now&&!m.r)out.push({t:m.t,k:'mv',b:id,txt:me?`Your colony on ${B.nm} packed up and set out for a site ${spWhere(B,col.c)}: ${spDist(B,m.f,col.c)} tiles.`:`${nm} packed up its colony on ${B.nm} and set out for a site ${spWhere(B,col.c)}.`});
      if(m.r&&m.t>=since&&m.t<=now&&me)out.push({t:m.t,k:'mvr',b:id,txt:`Your convoy on ${B.nm} turned back.`});
      if(m.a>=since&&m.a<=now)out.push({t:m.a,k:'mva',b:id,txt:me?`Your colony has arrived on ${B.nm}, ${spWhere(B,col.c)}.${col.cr.length?` ${col.cr.length===1?'One crate waits':col.cr.length+' crates wait'} to be unpacked.`:''}`:`The colony of ${nm} set down on ${B.nm}, ${spWhere(B,col.c)}.`});}
    if(me)for(const b of col.blds)if(b.u)for(const x of b.u)if(x.dm>SP_UNPACK&&x.d>=since&&x.d<=now)out.push({t:x.d,k:'bld',b:id,txt:`Raised to level ${spRom(spLvAt(b,x.d))} on ${B.nm}: ${SP_BLDS[id][b.k].n}.`});
    for(const b of col.blds){if(b.d<since||b.d>now)continue;const D=SP_BLDS[id][b.k];
      if(spUnpk(b)){if(me)out.push({t:b.d,k:'bld',b:id,txt:`Unpacked on ${B.nm}: ${D.n}.`});continue;}
      if(b.k==='sp')out.push({t:b.d,k:'sp',b:id,txt:me?`The Starport is ready. Mars is open to ${nm}.`:`${nm} opened a Starport on the Moon. Mars is next.`});
      else if(me)out.push({t:b.d,k:'bld',b:id,txt:`Completed on ${B.nm}: ${D.n}.`});
      else if(b.k==='os'||b.k==='te')out.push({t:b.d,k:b.k,b:id,txt:`${nm} ${b.k==='os'?'opened the Olympus Spaceport':'switched on a Terraforming Engine'} on Mars.`});}}
  /* the outpost, before the colony opens there */
  if(n.sp.op&&!n.sp.moon){const op=n.sp.op,B=SPB.moon;if(op.t>=since&&op.t<=now)out.push({t:op.t,k:'op',b:'moon',txt:me?`Your outpost is set up on the Moon, ${spWhere(B,op.c)}.`:`${nm} set up an outpost on the Moon, ${spWhere(B,op.c)}.`});
    const b=(spDecB(B,op.t,op.b||'')||[])[0];if(b&&me&&b.d>=since&&b.d<=now)out.push({t:b.d,k:'bld',b:'moon',txt:`Completed at your outpost: ${SP_BLDS.moon[b.k].n}.`});}
  return out;
}
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc)return [];const since=now-14*DAY,out=spOwnEvents(n,now,since,true).map(e=>({t:e.t,k:'space',kl:'Space',txt:e.txt,go:'space'}));
  if(n.sp&&(n.sp.mars||spAccess(n,'mars',now)))for(const [x,t,txt] of SP_TF_ST){const tt=spTfCross(x,now);if(tt&&tt>=since)out.push({t:tt,k:'space',kl:'Space',txt:`Mars, ${t}: ${txt}`,go:'space'});}
  const lu=spLunarDone(n,now);if(lu&&lu>=since&&!(n.sp&&n.sp.moon))out.push({t:lu+1,k:'space',kl:'Space',txt:n.sp&&n.sp.op?'The Lunar Colony is complete. Your colony can open at your outpost on the Moon.':'The Lunar Colony is complete. Choose a landing site on the Moon.',go:'space'});
  try{out.push(...spPointBell(n,now,since));}catch(e){}
  return out.sort((a,b)=>a.t-b.t).slice(-12);
});
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc||!n.sp)return [];const nm=nationLink(x.id,n.name,x.me);
  return spOwnEvents(n,now,now-30*DAY,false).filter(e=>e.k!=='bld'&&e.k!=='mile0'&&e.k!=='mvr').map(e=>({t:e.t,txt:esc(e.txt).replace(esc(n.name),nm)}));});
const SP_HL={land:['{P} plants its flag on {B}','One small step for {P}','{P} touches down on {B}','Lander from {P} reaches {B}, all bolts present'],
  mile2:['{P}’s {A} colony passes 100 million','A hundred million {D} now live on {B}','Standing room only in {P}’s {A} colony'],
  mile1:['{P}’s {A} colony reaches ten million'],mv:['{P} packs up its {A} colony','A convoy from {P} crosses {B}','{P}’s {A} colony goes looking for better ground'],sp:['{P} opens a Starport on the Moon','Next stop Mars, says {P}','{P}’s Starport takes its first bookings for Mars'],
  op:['{P} sets up an outpost on {B}','A beacon from {P} now holds a corner of {B}'],
  os:['{P} opens the Olympus Spaceport'],te:['{P} switches on a Terraforming Engine','Mars warms by a whisker, thanks to {P}']};
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id))return [];const from=+ctx.from||0,to=+ctx.to||0,out=[];
  const recs=[];if(S.nation&&S.nation.sp)recs.push({id:myId(),n:S.nation});for(const id of Object.keys(S.world||{}))if(id!==S.uid&&S.world[id].sp)recs.push({id,n:S.world[id]});
  for(const r of recs)for(const e of spOwnEvents(r.n,to,from,false)){if(e.t>to||!SP_HL[e.k])continue;const B=SPB[e.b],k='sp:'+e.k+':'+e.b+':'+r.id+':'+e.t,a=SP_HL[e.k];
    const h=a[hash(k)%a.length].split('{P}').join(r.n.name).split('{B}').join(B.id==='moon'?'the Moon':'Mars').split('{D}').join(r.n.demonym||'settlers').split('{A}').join(B.id==='moon'?'lunar':'Martian');const others=e.k==='land'&&spWorld(B).cols.some(C=>C.ok&&!C.op&&C.id!==r.id&&C.land<e.t);
    out.push({t:e.t,sec:e.k==='land'||e.k==='sp'?'world':'culture',h:cap1(h),b:e.txt+(others?' Other nations’ colonies are already up there, from every region of the known world.':e.k==='land'?' It is the first colony there: the best ground is still free.':''),who:[r.id],w:e.k==='land'?(e.b==='mars'?8:6):e.k==='sp'?7:4,k});}
  for(const [x,t,txt] of SP_TF_ST){const tt=spTfCross(x,to);if(tt&&tt>=from&&tt<=to)out.push({t:tt,sec:'world',h:`Mars reaches ${Math.round(x*100)}%: ${t}`,b:`${txt} Every Terraforming Engine on the planet helped, whichever region sent it.`,who:[],w:6,k:'sp:tf:'+x});}
  return out;
});
HELP_EXT.push({k:'space',t:'Space: the Moon and Mars',body:n=>{const m=spLunarAt();return `<p>Every nation of every region shares one Moon (${SPB.moon.COLS} × ${SPB.moon.ROWS} tiles) and one Mars (${SPB.mars.COLS} × ${SPB.mars.ROWS}). The Moon opens when you complete the <b>Lunar Colony</b> wonder, which unlocks once Mission Control has flown its first habitat test${m?` and you have ${fmtPopShort(m.p)} people`:''}. Each nation may have one colony on each body.</p>
  <p><b>The outpost.</b> Before that, the beacon of Mission Control’s cargo landing can become an outpost: one tile of the shared Moon that holds your site (other colonies must land more than ${SP_GAP} tiles away) and can run one Regolith Smelter or Helium-3 Extractor. It has no people. When the Lunar Colony is complete, your colony opens there.</p>
  <p><b>Landing.</b> Land on any tile except a crater rim${', mountain, canyon wall or volcano'}, more than ${SP_GAP} tiles from every other colony. It costs ${esc(costText(SP_LANDC.moon))} for the Moon and ${esc(costText(SP_LANDC.mars))} for Mars. A colony starts on one tile with ${fmt0(SP_POP0*1e6)} people and ${SP_E0} expansion points. On the Moon, a crew that Mission Control has prepared for launch brings ${fmt0(SP_POP_PREP*1e6)} settlers and 2 more points.</p>
  <p><b>Growing.</b> People grow towards the colony’s room: every tile adds some (${SP_CAP.moon[1]} million on a mare, ${SP_CAP.moon[5]} in a rille’s lava tube, ${SP_CAP.moon[0]} on the highlands) and each Habitat Dome or Pressurised Township adds 1.2 million. Growth is ${SP_R0.moon} a day on the Moon and ${SP_R0.mars} on Mars, more with Ice Mines and Greenhouse Farms.</p>
  <p><b>Expansion points.</b> A colony earns ${SP_EP0} points a day, plus ${SP_EPP} for every doubling of its people above ten thousand, plus 0.5 for each Solar Array or Dust Turbine (up to ${SP_EPB}). Colonies that border each other trade their surplus: each foreign colony touching yours adds 0.1 points a day, up to 0.5. Each point claims one free tile touching the colony, up to ${SP_TILES} tiles. The first claim to a tile wins; a claim that loses the race is refunded.</p>
  <p><b>Building.</b> Colony buildings are paid from your home stockpile, plus fuel for the journey (${SP_SHIP.moon.oil} oil and ${SP_SHIP.moon.h} hours to the Moon, ${SP_SHIP.mars.oil} oil and ${SP_SHIP.mars.h} hours to Mars; a Mass Driver or the Olympus Spaceport halves them). One building per tile, ${SP_BLD} per colony. Two building crews work at once; further orders wait their turn, up to ${SP_QUEUE} in all, and one that has not started can be called off for its price back. Smelters, extractors, mines and farms send iron, oil and food home every day (up to ${SP_BLDS.moon.rs.max} of each kind per colony), and every 25 million colonists add a crate of goods. A young colony’s buildings send ${Math.round(SP_INC_MIN*100)}% of their output, rising to all of it at ${SP_INC_FULL} million people. A Regolith Printer takes a quarter off the iron and the building time of everything after it.</p>
  <p><b>Levels.</b> Most buildings can be raised to level II and III: each level adds half the building’s first effect again (150%, then 200%), costs ${SP_UPF[2]}× and ${SP_UPF[3]}× its price and takes as long as building it. The building keeps working meanwhile. Space › Colony lists every building with its level.</p>
  <p><b>Demolishing.</b> Any building on the Moon can be demolished, the outpost’s too: select its tile, or find it in Space › Colony. It comes down at once and the tile is free again. The materials come back by its age: ${SP_DM_BACK*100}% of its price while it is being built and on the minute it is finished, less by the hour after that, and nothing once it is ${SP_DM_H} hours old. Each level counts from the hour that level was finished. A building that travelled in a crate brings nothing back. What an Observatory or a Hotel once added at home stays.</p>
  <p><b>Moving.</b> A colony can pack up and settle somewhere better: select a free tile on the map (or let Space › Colony suggest one) and choose Move your colony here. The convoy travels ${SP_MV_HEX} minutes and burns ${SP_MV_OIL} oil a tile (half with a Mass Driver), and may move once every ${SP_MV_CD/DAY} days. The land is given up, and every expansion point spent on it comes back; the buildings travel in crates and are unpacked free on arrival, ${SP_UNPACK} minutes each, onto tiles that suit them. On the road the people neither grow nor earn points, and nothing is sent home. The new site is held from the moment the convoy leaves; if another colony took it first, the convoy sets down on the nearest free tile. A convoy can turn back: the way home takes as long as the way out so far and burns nothing. An outpost moves the same way, for no fuel.</p>
  <p><b>Mars.</b> A lunar colony of ${SP_BLDS.moon.sp.req} million people may build a Starport; when it is finished, Mars is open. With good tiles, three visits a day and steady building, ${SP_BLDS.moon.sp.req} million on the Moon takes about four weeks; five to seven is more usual, and every landing site can get there. Three hundred tiles take about ten weeks.</p>
  <p><b>Terraforming.</b> Terraforming Engines on Mars (up to ${SP_TF_MAX} per colony) warm the whole planet for everyone, and each one running makes room for ${SP_BLDS.mars.te.cap} million more in its own colony. The level rises with the square root of the engines running: one nation’s four engines take about six months, sixteen engines about three. At 10% frost lakes appear, at 30% blue lakes, at 50% green lowlands, at 70% the canyons fill into seas, and Martian tiles hold more people as it rises.</p>
  <p><b>No war in space.</b> The Outer Space Treaty forbids it. Competition is for the best ground: maria, ice, canyons and prestige.</p>`;}});
function spLine(x,now){const n=x.n;if(!n||!n.sp)return [];const out=[];for(const id of ['moon','mars']){const B=SPB[id],col=spColony(B,n.sp[id],n.sp.tf);if(!col)continue;const W=spWorld(B),C=W.byId[x.me?myId():x.id];if(C&&C.done&&!C.ok)continue;const t=C?C.held.length:col.cells.length;
  out.push(`<p class="sp-line"><span class="chip">${id==='moon'?'Lunar colony':'Mars colony'}</span> ${esc(spPeople(spPop(col,now)))} on ${t===1?'one tile':t+' tiles'}${col.nm?`, ${esc(col.nm)}`:''} <button class="linkish small" data-act="sp-visit-show" data-b="${id}" data-id="${esc(x.me?myId():x.id)}">Show on the map</button></p>`);}return out;}
NATION_SECTIONS.push(nvTag('land',(x,now)=>{const n=x&&x.n;if(!n||n.npc)return '';const L=spLine(x,now);
  if(L.length)return `<section class="section sp-sec"><h2 class="h2">In space</h2>${L.join('')}</section>`;
  if(spAccess(n,'moon',now))return `<section class="section sp-sec"><h2 class="h2">In space</h2><p class="sp-line"><span class="chip">The Moon</span> The Lunar Colony is ready. <button class="linkish small" data-act="go" data-v="space">Choose a landing site</button></p></section>`;
  const m=spLunarAt();if(m&&spOpen(n,now)&&popNow(n,now)>=m.p*0.2)return`<section class="section sp-sec"><h2 class="h2">In space</h2><p class="sp-line"><span class="chip">The Moon</span> ${Math.min(99.9,popNow(n,now)/m.p*100).toFixed(1)}% of the way to the Lunar Colony. <button class="linkish small" data-act="go" data-v="space">See what it takes</button></p></section>`;
  return '';}));
vsAdd('sp',(x,now)=>{if(!x||x.npc||!x.n||!x.n.sp)return '';const L=spLine(x,now);return L.length?`<section class="sp-visit"><p class="eyebrow">In space</p>${L.join('')}</section>`:'';});
/* honours */
const spMileHit=(n,id,i)=>!!(n&&n.sp&&n.sp[id]&&n.sp[id].ml&&n.sp[id].ml[i]);
/* the road to the Moon: Mission Control's agency, its first picture, the rover, the chart, the letters and the crew it
   prepared. Those functions live in the Mission Control section further down; a goal runs only when a record is checked. */
const achMc=x=>x.npc?null:mcOf(x.n);
achDef('exp','mc-agency','b','Ground Control','Found your space agency at Mission Control.',1,x=>achYes(achMc(x)&&achMc(x).a),{fm:'bool'});
achDef('exp','mc-photo','b','Holiday Snaps','Bring home your agency’s first picture of the Moon.',1,x=>achYes(achMc(x)&&mcImg(x.n,x.now)),{fm:'bool'});
achDef('exp','mc-rover','s','Wheels on the Ground','Land a rover on the Moon.',1,x=>achYes(achMc(x)&&mcDone(x.n,'rover',x.now)),{fm:'bool'});
achDef('exp','mc-chart','g','Selenographer','Chart 80 of the Moon’s 160 sectors in full at Mission Control.',80,x=>{if(!achMc(x))return 0;let k=0;for(const v of mcReveal(x.n,x.now))if(v>=2)k++;return k;});
achDef('exp','mc-letters','g','Dear Dr. Okafor','Answer all fourteen letters from Mission Control.',14,x=>{const w=achMc(x);return w?w.c.length:0;});
achDef('exp','mc-prep','g','Well Prepared','Land on the Moon with a crew that flew Mission Control’s launch preparation.',1,x=>{const o=!x.npc&&x.n.sp&&x.n.sp.moon;return achYes(o&&achMc(x)&&mcPrepFlown(x.n,o.t));},{fm:'bool'});
/* the colony on the Moon: the record's own colony, and the tiles it holds on the shared Moon */
const achMoon=x=>achM(x,'sp:moon',()=>{const o=!x.npc&&x.n.sp&&x.n.sp.moon;return o?spColony(SPB.moon,o):null;});
const achMoonC=x=>achM(x,'sp:moonC',()=>{if(!achMoon(x))return null;const C=spWorld(SPB.moon).byId[x.me?myId():x.id];return C&&C.ok?C:null;});
const achMoonRun=(x,k,t)=>{const col=achMoon(x);return col?col.blds.filter(b=>b.k===k&&b.d<=x.now&&(t==null||spT(SPB.moon,b.c)===t)).length:0;};
const SP_LUNAR_DAY=29.53*DAY;
achDef('exp','sp-moon','g','One Small Step','Land a colony on the Moon.',1,x=>achYes(!x.npc&&x.n.sp&&x.n.sp.moon),{fm:'bool'});
/* first on the Moon: landings are replayed by the minute, ties going to the lower nation id (as in spReplay) */
achDef('exp','sp-moon-first','p','First on the Moon','Land the first colony on the Moon, before every nation of every region.',1,x=>{const C=achMoonC(x);if(!C)return 0;const m=c=>Math.floor((c.land-SP_EP)/SP_MIN);
  return achYes(spWorld(SPB.moon).cols.every(o=>o===C||!o.ok||m(o)>m(C)||(m(o)===m(C)&&o.id>C.id)));},{fm:'bool'});
achDef('exp','sp-moon1','b','A Million Moonwalkers','Grow your lunar colony to a million people.',1,x=>achYes(!x.npc&&spMileHit(x.n,'moon',0)),{fm:'bool'});
achDef('exp','sp-moon10','s','Ten Million Under Glass','Grow your lunar colony to ten million people.',1,x=>achYes(!x.npc&&spMileHit(x.n,'moon',1)),{fm:'bool'});
achDef('exp','sp-moon100','p','A Hundred Million Lunatics','Grow your lunar colony to 100 million people.',1,x=>achYes(!x.npc&&spMileHit(x.n,'moon',2)),{fm:'bool'});
achDef('exp','sp-moon-t50','s','Lunar Real Estate','Hold 50 tiles on the Moon.',50,x=>{const C=achMoonC(x);return C?C.held.length:0;});
achDef('exp','sp-moon-t300','g','The Treaty Limit',`Hold ${SP_TILES} tiles on the Moon, as many as one colony may.`,SP_TILES,x=>{const C=achMoonC(x);return C?C.held.length:0;});
achDef('exp','sp-moon-ground','g','Field Geology','Hold all eight kinds of lunar ground, from the maria and the rilles to the polar ice.',SP_MOON_T.length,x=>{const C=achMoonC(x);return C?new Set(C.held.map(c=>spT(SPB.moon,c)).filter(t=>t>=0)).size:0;});
achDef('exp','sp-moon-ice','s','Water in the Dark','Run an Ice Mine in a crater on the Moon that never sees the Sun.',1,x=>achYes(achMoonRun(x,'im')),{fm:'bool'});
achDef('exp','sp-moon-sun','s','Midnight Sun','Run a Solar Array on the lunar polar uplands, where the Sun never sets.',1,x=>achYes(achMoonRun(x,'sa',7)),{fm:'bool'});
achDef('exp','sp-moon-he8','s','Helium Rush','Run eight Helium-3 Extractors in your lunar colony.',8,x=>achMoonRun(x,'he'));
achDef('exp','sp-moon-obs','s','The Quiet Side','Build an Observatory on the Moon.',1,x=>achYes(achMoonRun(x,'ob')),{fm:'bool'});
achDef('exp','sp-moon-md','s','Lunar Express','Build a Mass Driver on the Moon, and ship goods home by rail.',1,x=>achYes(achMoonRun(x,'md')),{fm:'bool'});
achDef('exp','sp-moon-port','g','Next Stop, Mars','Open a Starport on the Moon.',1,x=>achYes(achMoonRun(x,'sp')),{fm:'bool'});
/* the eight kinds there were when the honour began (20 Dec 2026: five more came, and the honour stayed as it was) */
const SP_ALL8=['hd','rs','he','im','sa','md','ob','sp'];
achDef('exp','sp-moon-all','g','One of Everything','Run one of each of the eight first kinds of lunar building in your colony: Habitat Dome, Regolith Smelter, Helium-3 Extractor, Ice Mine, Solar Array, Mass Driver, Observatory and Starport.',SP_ALL8.length,x=>SP_ALL8.filter(k=>achMoonRun(x,k)).length);
achDef('exp','sp-moon-nb','s','Over the Garden Wall','Have the colonies of three other nations border yours on the Moon.',3,x=>{const C=achMoonC(x);return C?spNbrs(SPB.moon,C).length:0;});
achDef('exp','sp-moon-year','g','Twelve Lunar Days','Keep a colony on the Moon for twelve lunar days, nearly a year at home.',12,x=>{const o=!x.npc&&x.n.sp&&x.n.sp.moon;return o?Math.min(12,Math.floor((x.now-o.t)/SP_LUNAR_DAY)):0;});
achDef('exp','sp-mars','p','Red Letter Day','Land a colony on Mars.',1,x=>achYes(!x.npc&&x.n.sp&&x.n.sp.mars),{fm:'bool'});
achDef('exp','sp-te4','g','Weather Makers','Keep four Terraforming Engines running in your Mars colony.',1,x=>{if(x.npc||!x.n.sp||!x.n.sp.mars)return 0;try{const col=spColony(SPB.mars,x.n.sp.mars,x.n.sp.tf);return achYes(!!col&&col.blds.filter(b=>b.k==='te'&&b.d<=x.now).length>=SP_TF_MAX);}catch(e){return 0;}},{fm:'bool'});
achDef('exp','sp-blue','p','Blue Mars','Keep a Terraforming Engine running until the canyons of Mars fill into seas.',1,x=>{if(x.npc||!x.n.sp||!x.n.sp.mars)return 0;try{const col=spColony(SPB.mars,x.n.sp.mars,x.n.sp.tf);return achYes(col&&col.blds.some(b=>b.k==='te'&&b.d<=x.now)&&(x.n.sp.tf||0)>=0.7);}catch(e){return 0;}},{fm:'bool'});

/* ───────── land credits: land held at the switch is paid for ───────── */
/* The switch to land credits turned every hex a nation then held into a claim, its starting core included,
   and charged a credit for each, so those nations' next credits (from growth, milestones or expeditions)
   silently went to cover land they already had. Those claims sit inside the nation's natural core (the
   CORE_HEXES its core would grow into with no claims of its own), which no ordinary claim can, so they mark a
   converted nation. Once per nation, the whole burst of converted claims is marked as paid for (n.lcgT): the
   land stays exactly as it is, and only claims made after the switch count against credits. */
function coreRepair(n){
  if(!Array.isArray(n.claims)||!n.claims.length)return 0;
  const T=territory(),mi=T.byId[myId()];if(mi===undefined)return 0;
  const me=T.list[mi],over=new Map();for(let c=0;c<MAP.N;c++){const o=T.owner[c];if(o>=0&&o!==mi)over.set(c,1);}
  const g=grow([{cap:me.cap,budget:CORE_HEXES,w:me.w,cm:true},{cap:-1,budget:0,w:1}],over);
  const inCore=n.claims.filter(e=>g.owner[e.c]===0);if(!inCore.length)return 0;
  n.lcgT=Math.max(...inCore.map(e=>e.t))+1000;
  return n.claims.filter(e=>e.t<=n.lcgT).length;
}
/* claims that cost a credit: those still held, less the ones paid for at the switch */
function claimsUsed(n,T,i){
  const u=(T.claimUsed&&T.claimUsed[i])||0;if(!n||!n.lcgT||!Array.isArray(n.claims))return u;
  let g=0;for(const e of n.claims)if(e.t<=n.lcgT&&T.owner[e.c]===i)g++;return Math.max(0,u-g);
}
NORM_HOOKS.push((n,d)=>{if(typeof d.lcgT==='number'&&isFinite(d.lcgT)&&d.lcgT>0)n.lcgT=d.lcgT;});
NORM_HOOKS.push((n,d)=>{if(d.lcfx===1)n.lcfx=1;});
/* claims ahead of the credits earned (after war losses of population, a move, or a penalty) are covered first */
function landDeficitNote(n){
  try{const T=territory(),mi=T.byId[myId()];if(mi===undefined)return '';const used=claimsUsed(n,T,mi),earned=landEarned(n);
    return used>earned?` You hold ${used-earned} claimed ${used-earned===1?'hex':'hexes'} more than your credits cover, so new credits pay for ${used-earned===1?'that':'those'} first.`:'';}catch(e){return '';}
}

/* ───────── the tile inspector: click any hex to see what is known about it ───────── */
MAP_CLICK.push(ctx=>{if(ctx.kind!=='main'||!S.nation||cellOf(S.nation.loc)<0)return false;S.mapInspect=ctx.cell>=0?ctx.cell:null;return false;});
function inspHow(T,o,cell){
  const x=T.list[o];if(!x)return '';const n=x.n;
  if(T.occ&&T.occ[cell])return 'taken in war';
  if(cell===x.cap)return 'its capital';
  if(RECL.owner.get(cell)===x.id)return 'reclaimed from the sea';
  if(!x.npc&&Array.isArray(n.claims)){const e=n.claims.find(q=>q.c===cell);if(e)return 'claimed on '+fmtDate(e.t);}
  return x.npc?'its homeland':'its starting core';
}
function inspectFacts(T,cell,noHead){
  const t=MAP.T[cell],mi=T.byId[myId()],o=T.owner[cell],row=(k,v)=>v?`<div><dt>${k}</dt><dd>${v}</dd></div>`:'';
  let h='';
  if(t>=2){
    const cl=climateOf(cell),y=['food','timber','iron'].filter(r=>CELL_RES[r][cell]>0.05).map(r=>fmtAmt(CELL_RES[r][cell])+' '+resName(r));if(CELL_RES.oil[cell])y.push('an oil deposit');if(IRON_DEP[cell])y.push('a large iron deposit');
    if(!noHead)h+=row('Terrain',esc(terrName(cell))+' on '+esc(landName(cell)));
    h+=row('Held by',o<0?'Nobody':o===mi?`You, ${esc(inspHow(T,o,cell))}`:`${esc(T.list[o].n.name)}, ${esc(inspHow(T,o,cell))}`);
    let ct=null;try{ct=cityState(T).byCell.get(cell);}catch(e){}if(ct)h+=row(ct.cap?'Capital':'City',esc(ct.nm))+cpRows(ct,T,row);
    h+=row('Yields a day',y.length?esc(list(y)):'Little');
    if(cl)h+=row('Climate',`${esc(cl.kind)}, ${Math.round(cl.temp)} °C on average, ${Math.round(cl.rain)} mm of rain a year`);
  }else if(isLake(cell)){
    if(!noHead)h+=row('Water','A lake in '+esc(lakeShore(cell)));
    h+=row('Held by',o<0?'Nobody':o===mi?`You, ${esc(inspHow(T,o,cell))}`:`${esc(T.list[o].n.name)}, ${esc(inspHow(T,o,cell))}`);
    h+=row('Yields a day','Nothing');
  }else h+=row('Water',t===1?'Shallow sea along the coast':'Open ocean');
  if(t<2){const k=fsAt(cell);if(k)h+=row(k===1?'Fishing ground':'Whales',esc(fsSays(k,cell,T)));}
  if(SITE_AT.has(cell)&&xpSeen(SITE_AT.get(cell))){const si=SITE_AT.get(cell),r=discoveries().get(si);h+=row('Discovery',esc(siteLabel(si))+(r?` · found by ${esc(r.name||'a nation')}`:' · not yet found'));}
  if(mi!==undefined&&o!==mi){const d=hexDist(T.list[mi].cap,cell);h+=row('From your capital',d+(d===1?' hex':' hexes'));}
  return `<dl class="mp-dl insp-dl">${h}</dl>`;
}
/* a fishing ground or whale spot in words, with the cities of anybody's whose Harbour reaches it */
function fsSays(k,cell,T){
  const R=k===1?FS_FISH_R:FS_WHALE_R,hb=[];
  try{for(const ct of cityState(T).all)if(ct.active&&ct.done.includes('harbour')){const F=fsNear(ct.c);if((k===1?F.f:F.w).some(([j])=>j===cell))hb.push(ct.nm);}}catch(e){}
  const what=k===1?`Food +${FS_FISH_FOOD} a day for every city with a Harbour within ${R} hexes`:`Tourism +${FS_WHALE_TOUR}, once, for every city with a Harbour within ${R} hexes`;
  return what+(hb.length?`: ${hb.length>3?`${hb.slice(0,3).join(', ')} and ${hb.length-3} more`:list(hb)} ${hb.length===1?(k===1?'fishes':'watches'):(k===1?'fish':'watch')} here.`:'. No Harbour reaches it yet.');
}
function inspStatus(T,cell){
  const n=S.nation,mi=T.byId[myId()],t=MAP.T[cell],o=T.owner[cell];
  if(t<2&&!isLake(cell))return `<p class="hint">Open sea can’t be claimed, only land and lakes. Coastal nations sometimes reclaim shallow sea through their decisions.</p>`;
  if(o>=0)return o===mi?'':t<2?`<p class="hint">Held by ${esc(T.list[o].n.name)}. A lake others hold cannot be taken.</p>`:`<p class="hint">Held by ${esc(T.list[o].n.name)}. Land others hold can only be taken in war.</p>`;
  if(T.isCap[cell])return '';
  const ban=claimBanNote(T,cell,n);if(ban)return ban;
  const adj=claimFrontier(T).has(cell),cr=landCredits(n);
  if(!adj)return `<p class="hint">${esc(claimWhy(T,cell))}</p>`;
  if(cr<1&&lcPaused(n))return `<p class="hint">Free and reachable. ${lhPauseNote()}</p>`;
  if(cr<1){const np=nextCreditPop(n);return `<p class="hint">Free and reachable. You have no land credits to spend${np?`: the next arrives at ${fmtPop(np)} people`:''}.${esc(landDeficitNote(n))}</p>`;}
  const plan=blockPlan(T,BLOCKS.of[cell],cell).slice(0,cr);
  return `<div class="row" style="margin-top:14px"><button class="btn" data-act="insp-one" data-c="${cell}">Claim this hex (1 credit)</button>${plan.length>1?`<button class="btn ghost" data-act="insp-block" data-c="${cell}">Claim ${plan.length} hexes of this block (${plan.length} credits)</button>`:''}</div><p class="hint" style="margin-top:8px">You have ${cr} land ${cr===1?'credit':'credits'}.</p>`;
}
function inspectPanel(T,cell){
  if(!(cell>=0&&cell<MAP.N))return '';
  const t=MAP.T[cell],head=t>=2?`${esc(terrName(cell))} on ${esc(landName(cell))}`:isLake(cell)?`Lake in ${esc(lakeShore(cell))}`:esc(TERRAIN[t]||'Sea');
  return `<div class="insp"><div class="insp-top"><p class="eyebrow">Tile inspector</p><button class="insp-x" data-act="insp-close" aria-label="Close the tile inspector">×</button></div><h2 class="mp-h">${head}</h2>${inspectFacts(T,cell,true)}${inspStatus(T,cell)}</div>`;
}
/* the same facts under the other panels: your own hex, a claimable block, a nation's land, a target. Open wherever the
   panel above is about something else than the hex (a nation, a target, a discovery), so every hex says what is on it;
   your own hex says it above, and keeps them folded. What the player folds or opens is kept for the visit (data-uxk) */
MAP_PANEL.push(ctx=>{
  const c=S.mapInspect;if(c==null||c<0||!S.nation||cellOf(S.nation.loc)<0)return '';
  if(S.mapCell==null&&S.mapTarget==null&&!S.mapClaim&&S.mapSel==null)return '';
  if(S.mapSite!=null&&SITES[S.mapSite]&&SITES[S.mapSite].c!==c)return '';
  const T=territory();return `<details class="insp-more" data-uxk="tile"${S.mapClaim||S.mapSite!=null||S.mapSel!=null||S.mapTarget!=null?' open':''}><summary>Tile details</summary>${inspectFacts(T,c)}</details>`;
});
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a==='insp-close'||a==='map-desel'){S.mapInspect=null;if(a==='insp-close'){updateMapPanel();redrawMaps();}return;}
  if(a!=='insp-one'&&a!=='insp-block')return;
  const c=+b.dataset.c,T=territory(),cr=landCredits(S.nation);if(!(c>=0)||cr<1)return;
  if(!freeCell(T,c)||!claimFrontier(T).has(c)){S.mapMsg='That land is no longer free.';updateMapPanel();return;}
  const cells=a==='insp-one'?[c]:blockPlan(T,BLOCKS.of[c],c).slice(0,cr);
  writeClaims(cells,`${S.nation.name} has claimed ${cells.length===1?'a hex':cells.length+' hexes'} ${placePhrase(cells[0])}.`);
});
HELP_EXT.push({k:'inspect',t:'The tile inspector',body:()=>`<p>Click any hex on the map to see what is known about it: its terrain, landmass, climate and daily yields, who holds it and how (a starting core, a claim, a conquest or land reclaimed from the sea), any city, discovery, river, lake or weather, and how far it lies from your capital. Free land next to your borders can be claimed from there with a land credit, one hex at a time or a whole block, and so can a lake: water shut in by land, which your colour covers more faintly.</p><p>A hex of your own says how its land ranks among all you hold, whatever stands on it. On another nation’s land, and on a discovery, the same facts stand under Tile details.</p><p>Your starting core of ${CORE_HEXES} hexes is always free. Land you claim costs one credit a hex.</p>`});
/* run the repair soon after load, once the record (local or shared) has settled */
{let lcfxTries=0;const lcfxT=setInterval(()=>{try{if(++lcfxTries>30){clearInterval(lcfxT);return;}const n=S.nation;if(!n||!n.name||S.moving||cellOf(n.loc)<0)return;if(n.lcfx){clearInterval(lcfxT);return;}if(window.claude&&typeof window.claude.use==='function'&&S.mode!=='world'&&lcfxTries<6)return;commit(clone(n));clearInterval(lcfxT);}catch(e){}},2000);}

/* ───────── Round 11 (H): the asteroid belt and the research tree for space mining ───────── */
/* A finished Olympus Spaceport on Mars lets a nation launch the Belt Expedition once: a 90-day (BT_VOY_D) spiral out
   from Mars. On arrival it founds a station that travels with an asteroid of its choice, sends mining missions
   to the rocks around it (a d20 roll on arrival), claims what it works, and researches better miners.
   One belt for every region: 20,000 asteroids generated from a hash, on Keplerian orbits (positions are a pure
   function of time), shared claims replayed from every record (the first claim wins; claims lapse), and
   platinum strikes that start 48-hour rushes.
   Saved field (own record only, see btNorm): n.belt = {v,d,nm,ev,st,sa,mv,m,hw,rd,rq,rp,ra,rl,rn}. */
const BT_N=20000,BT_EP=Date.UTC(2026,0,1),BT_MIN=60000,BT_VOY_D=90,BT_VOY=BT_VOY_D*DAY,BT_SEED=0x6b31,BT_KM=149.6e6;
const BT_A0=2.06,BT_A1=3.3,BT_PR=90,BT_RA=2.6,BT_MARS=1.524,BT_RUSH_R=0.12,BT_RUSH_H=48,BT_MINE_H=1;
/* the Kirkwood gaps, where Jupiter has cleared the orbits: [AU, half-width, resonance] */
const BT_GAPS=[[2.502,0.026,'3:1'],[2.825,0.022,'5:2'],[2.958,0.018,'7:3'],[3.279,0.03,'2:1']];
const BT_TY=[{k:'c',n:'Carbonaceous',d:'water and organics',col:['#5d5a55','#8f8a80']},{k:'s',n:'Silicate',d:'metals and stone',col:['#a7865c','#c9a77a']},{k:'m',n:'Metallic',d:'iron and nickel',col:['#6d7f8e','#9fb2c2']},{k:'i',n:'Icy',d:'water ice',col:['#7fb2c4','#b4dbe6']}];
const BT_DEST=[{k:'inner',a:2.3,n:'the inner belt',d:'Mostly silicate rocks: iron and stone, close to Mars.'},{k:'middle',a:2.68,n:'the middle belt',d:'A mix of everything, with the metallic families where platinum hides.'},{k:'outer',a:3.08,n:'the outer belt',d:'Carbonaceous and icy rocks: water for fuel and for the colonies.'}];
/* orbital period in days at a AU (Kepler: P grows as a^1.5), and the mean motion in radians per ms */
const btPer=a=>BT_PR*Math.pow(a/BT_RA,1.5);
const btMot=a=>2*Math.PI/(btPer(a)*DAY);

/* names: grand classical ones for the biggest, then a mix of myth, invented scholars and the odd committee */
const BT_GRAND=['Concordia','Pallas','Juno','Vesta','Hygiea','Astraea','Hebe','Iris','Flora','Metis','Eunomia','Psyche','Thetis','Melpomene','Fortuna','Massalia','Lutetia','Kalliope','Thalia','Themis','Phocaea','Proserpina','Euterpe','Bellona','Amphitrite','Urania','Euphrosyne','Pomona','Polyhymnia','Circe'];
const BT_MYTH=['Pollux','Castor','Ostra','Antiope','Leda','Ariadne','Nemesis','Daphne','Isis','Electra','Niobe','Galatea','Europa','Calypso','Alcmene','Danae','Echo','Erato','Hesperia','Klotho','Lachesis','Atropos','Medea','Penelope','Persephone','Sappho','Thisbe','Undina','Aegle','Arethusa','Aurora','Bertha','Camilla','Diana','Dido','Eos','Eva','Gaia','Hera','Hermione','Ianthe','Ino','Io','Juewa','Kleopatra','Laetitia','Latona','Leto','Lydia','Maia','Melete','Minerva','Mnemosyne','Nausikaa','Nysa','Ophelia','Pandora','Parthenope','Pales','Peitho','Rhea','Selene','Semele','Sibylla','Sylvia','Terpsichore','Tyche','Virginia','Xanthe','Zelinda','Achates','Aeneas','Ajax','Anchises','Diomedes','Hector','Nestor','Odysseus','Patroclus','Priamus','Troilus','Menelaus','Agamemnon','Orpheus','Perseus','Theseus','Jason','Icarus','Daedalus','Talos','Argus','Chiron','Pegasus','Phaethon','Prometheus','Atlas','Hyperion','Oceanus','Tethys','Mimas','Enceladus','Dione','Janus','Vertumnus','Sylvanus','Faunus','Pomona','Silvia','Lavinia','Hersilia','Egeria','Carmenta','Feronia','Volturna','Cardea','Rumina','Stata','Meditrina'];
const BT_DESK=['Quorum','Minutiae','Footnote','Addendum','Subcommittee','Red Tape','Mandate','Precedent','Annex','Ballot','Errata','Memorandum','Rubber Stamp','In Tray','Out Tray','Postscript','Proviso','Recess','Rider','Standing Order','Tea Break','Due Process','Abstention','Codicil','Filibuster','Gazette','Hansard','Petition','Protocol','Sinecure'];
const BT_LAT1=['Al','Bel','Cor','Dal','Er','Fel','Gal','Hel','Il','Jun','Kal','Lyr','Mel','Nor','Or','Pel','Quin','Ros','Sel','Tal','Ul','Val','Xan','Zel','Am','Bri','Cas','Dor','Ev','Fl','Gr','Hes','Is','Lav','Mir','Nym','Ost','Per','Rhe','Syl'],BT_LAT2=['ana','ella','ia','ora','ina','eia','yx','is','on','ara','enna','ilda','oria','une','essa','ope','alis','ira','ux','andra'];
const BT_FAMN=['Hestia','Koronis','Eos','Themis','Flora','Vesta','Nysa','Hygiea','Eunomia','Gefion','Maria','Adeona','Dora','Merxia','Agnia','Erigone','Massalia','Lixiaohua','Veritas','Ursula','Meliboea','Euphrosyne','Brangane','Karin','Iannini','Datura'];

/* ── the asteroids ── generated once, lazily, from the hash: semi-major axis, phase, eccentricity, type,
   size (the number follows size, as in real catalogues), a hidden richness and, for some metallic rocks,
   platinum-group veins. A quarter belong to families (collision fragments) that share an orbit: the
   metallic families are where platinum clusters, so a strike makes the rocks around it worth a look. */
const btHs=(i,k)=>spH(i,k,BT_SEED);
function btFams(){
  if(BT.fams)return BT.fams;const out=[];
  for(let f=0;f<BT_FAMN.length;f++){let a=0;for(let q=0;q<9;q++){a=2.12+1.12*btHs(f,500+q);if(!BT_GAPS.some(([g,w])=>Math.abs(a-g)<w+0.03))break;}
    const u=btHs(f,520);let ty=u<0.34?2:u<0.6?1:u<0.86?0:3;if(ty===3&&a<2.8)ty=0;
    out.push({i:f,nm:BT_FAMN[f],a,da:0.007+0.018*btHs(f,521),ph:btHs(f,522)*6.2832,dph:0.05+0.2*btHs(f,523),ty});}
  return BT.fams=out;
}
const BT_TYP=[[2.5,[0.22,0.58,0.16,0.04]],[2.825,[0.4,0.34,0.18,0.08]],[2.96,[0.5,0.2,0.14,0.16]],[9,[0.5,0.12,0.1,0.28]]];
function btPickTy(a,u){const p=BT_TYP.find(t=>a<t[0])[1];let s=0;for(let k=0;k<4;k++){s+=p[k];if(u<s)return k;}return 3;}
function btAst(){
  if(BT.A)return BT.A;const t0=performance.now(),N=BT_N,F=btFams();
  const A={a:new Float32Array(N),mo:new Float64Array(N),ph:new Float32Array(N),e:new Float32Array(N),w:new Float32Array(N),ty:new Uint8Array(N),km:new Float32Array(N),rich:new Float32Array(N),pt:new Uint8Array(N),fam:new Int16Array(N).fill(-1),nm:new Array(N)};
  for(let i=0;i<N;i++){
    let a,ph,ty;const fm=i>=40&&btHs(i,1)<0.27?F[Math.floor(btHs(i,2)*F.length)]:null;
    if(fm){a=fm.a+(btHs(i,3)+btHs(i,4)-1)*fm.da;ph=fm.ph+(btHs(i,5)+btHs(i,6)-1)*fm.dph;ty=btHs(i,7)<0.86?fm.ty:btPickTy(a,btHs(i,8));A.fam[i]=fm.i;}
    else{for(let q=0;q<8;q++){a=BT_A0+(BT_A1-BT_A0)*(btHs(i,10+q)*0.55+btHs(i,30+q)*0.45);if(!BT_GAPS.some(([g,w])=>Math.abs(a-g)<w))break;}
      ph=btHs(i,9)*6.2832;ty=btPickTy(a,btHs(i,8));}
    A.a[i]=a;A.mo[i]=btMot(a);A.ph[i]=ph;A.e[i]=0.004+0.036*Math.pow(btHs(i,40),1.6);A.w[i]=btHs(i,41)*6.2832;A.ty[i]=ty;
    A.km[i]=Math.max(1.2,940*Math.pow(i+1,-0.55)*(0.8+0.4*btHs(i,42)));
    A.rich[i]=Math.pow(btHs(i,43),1.15);
    if(ty===2)A.pt[i]=btHs(i,44)<(fm&&fm.ty===2?0.3:0.07)?1:0;
    const u=btHs(i,45);A.nm[i]=i<BT_GRAND.length?BT_GRAND[i]:u<0.32?BT_MYTH[Math.floor(btHs(i,46)*BT_MYTH.length)]:u<0.62?spScholar(btHs(i,47)):u<0.96?BT_LAT1[Math.floor(btHs(i,49)*BT_LAT1.length)]+BT_LAT2[Math.floor(btHs(i,50)*BT_LAT2.length)]:BT_DESK[Math.floor(btHs(i,48)*BT_DESK.length)];
  }
  A.ms=performance.now()-t0;return BT.A=A;
}
/* size classes: tiny under 6 km, small, medium, large, huge over 100 km */
const BT_SZ=[[6,'tiny',-1,0.5],[12,'small',0,0.8],[30,'medium',0,1],[100,'large',1,1.3],[1e9,'huge',2,1.7]];
const btSz=x=>{const k=btAst().km[x];return BT_SZ.find(s=>k<s[0]);};
/* "(4127) Pollux", or the name a nation gave it after a platinum strike */
function btName(x,W){const A=btAst();if(!(x>=0&&x<BT_N))return '';const r=W&&W.names&&W.names.get(x);return `(${x+1}) ${r?r.nm:A.nm[x]}`;}

/* ── where things are ── the angle grows with the mean motion; a small eccentricity breathes the radius.
   Screen y is minus the orbital y, so the belt turns anticlockwise seen from the north. */
function btPos(x,t){const A=btAst(),th=A.ph[x]+A.mo[x]*(t-BT_EP),r=A.a[x]*(1-A.e[x]*Math.cos(th-A.w[x]));return [r*Math.cos(th),-r*Math.sin(th)];}
function btDist(x,y,t){const [a,b]=btPos(x,t),[c,d]=btPos(y,t);return Math.hypot(a-c,b-d);}
/* every asteroid at the second of time t, memoised (about 1 ms for 20,000) */
function btAll(t){
  const k=Math.floor(t/1000);if(BT.P&&BT.P.k===k)return BT.P;t=k*1000;const A=btAst(),N=BT_N,X=BT.P&&BT.P.X||new Float32Array(N),Y=BT.P&&BT.P.Y||new Float32Array(N),dt=t-BT_EP;
  for(let i=0;i<N;i++){const th=A.ph[i]+A.mo[i]*dt,r=A.a[i]*(1-A.e[i]*Math.cos(th-A.w[i]));X[i]=r*Math.cos(th);Y[i]=-r*Math.sin(th);}
  return BT.P={k,X,Y,t};
}
/* the asteroids within R of a point at time t, nearest first */
function btNear(px,py,R,t,lim){const P=btAll(t),out=[];for(let i=0;i<BT_N;i++){const dx=P.X[i]-px,dy=P.Y[i]-py,d=dx*dx+dy*dy;if(d<R*R)out.push([Math.sqrt(d),i]);}out.sort((a,b)=>a[0]-b[0]);return (lim?out.slice(0,lim):out);}
/* Mars, for the launch: a circular orbit at 1.524 AU */
const btMarsTh=t=>0.9+btMot(BT_MARS)*(t-BT_EP);
function btMarsPos(t){const th=btMarsTh(t);return [BT_MARS*Math.cos(th),-BT_MARS*Math.sin(th)];}

/* ── the voyage ── a low-thrust spiral: the ship keeps orbiting the Sun as it climbs from Mars to the chosen
   orbit, so it winds round about twice on the voyage, then parks among the rocks at that radius */
function btVoyGeo(v,d){
  const key=v+'|'+d;BT.vg=BT.vg||new Map();const hit=BT.vg.get(key);if(hit)return hit;
  const rD=BT_DEST[d].a,N=300,pts=[],cum=[0];let th=btMarsTh(v),L=0;
  for(let k=0;k<=N;k++){const f=k/N,s=f*f*(3-2*f),r=BT_MARS+(rD-BT_MARS)*s;if(k){th+=btMot(r)*(BT_VOY/N);}
    const x=r*Math.cos(th),y=-r*Math.sin(th);if(k){const p=pts[k-1];L+=Math.hypot(x-p[0],y-p[1]);cum.push(L);}pts.push([x,y]);}
  const g={v,d,rD,pts,cum,len:L,thA:th,turns:(th-btMarsTh(v))/6.2832};if(BT.vg.size>200)BT.vg.clear();BT.vg.set(key,g);return g;
}
/* the ship at time t: a point on the spiral, or parked at the arrival radius after day 150 */
function btShipAt(v,d,t){
  const g=btVoyGeo(v,d),f=clamp((t-v)/BT_VOY,0,1);
  if(t>=v+BT_VOY){const th=g.thA+btMot(g.rD)*(t-v-BT_VOY);return {x:g.rD*Math.cos(th),y:-g.rD*Math.sin(th),f:1,km:g.len*BT_KM};}
  const k=f*(g.pts.length-1),i=Math.min(g.pts.length-2,Math.floor(k)),u=k-i,a=g.pts[i],b=g.pts[i+1];
  return {x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,f,km:(g.cum[i]+(g.cum[i+1]-g.cum[i])*u)*BT_KM,ang:Math.atan2(b[1]-a[1],b[0]-a[0])};
}
const BT={fams:null,A:null,P:null,extra:null,ver:0,m:{},test:{}};
/* ───────── the research tree: six branches, six tiers, some cross-branch prerequisites ─────────
   Node index = branch × 6 + tier − 1, kept as a 36-bit mask in n.belt.rd (arithmetic, not 32-bit operators). */
const BT_BR=[['p','Prospecting','Know what you are digging before you dig it.'],['e','Extraction','More out of every rock.'],['d','Propulsion','Faster ships and a longer reach.'],['a','Automation','More crews, and robots that never ask for leave.'],['f','Refining','Better conversion of hauls into home resources.'],['l','Logistics','Longer claims, more of them, and a station on the move.']];
const BT_TIER=[{rp:50,h:8,cost:{goods:40}},{rp:110,h:18,cost:{goods:60,iron:40}},{rp:190,h:30,cost:{iron:90,goods:80}},{rp:300,h:48,cost:{iron:120,oil:60,goods:100}},{rp:430,h:72,cost:{iron:160,oil:100,goods:140}},{rp:600,h:96,cost:{iron:220,oil:160,goods:200}}];
/* nodes priced by what they do, against their tier: Second Crew doubles the mining, two others only show information */
const BT_RPX={a1:2,p1:0.6,p4:0.6};
const BT_RS=[
  ['p1','Spectroscopy','See every asteroid’s type before you send a ship: the belt map shows carbonaceous, silicate, metallic and icy rocks in their colours.',[],{types:1}],
  ['p2','Core Sampling','See every asteroid’s richness (yields ×0.5 to ×1.5) before sending, and +1 on every roll: the crews know where to dig.',[],{rich:1,roll:1}],
  ['p3','Strike Sense','+1 on every roll.',[],{roll:1}],
  ['p4','Platinum Assay','Shows which metallic rocks carry platinum-group veins. Only they can give a platinum strike.',['f1'],{pt:1}],
  ['p5','Rush Detection','Hear of every rush the moment it starts, and missions into a rush roll +5 instead of +3.',[],{rushx:1}],
  ['p6','Deep Survey','+2 on rolls at metallic rocks.',[],{metal:2}],
  ['e1','Diamond Drills','Every haul ×1.2.',[],{yield:1.2}],
  ['e2','Sifting Rigs','Rubble only on a roll of 4 or less (was 6).',[],{sift:1}],
  ['e3','Bigger Holds','Ships carry 30% more (hauls ×1.3), for 30% more supplies.',[],{hold:1.3}],
  ['e4','Shaped Charges','A rich vein on 16 or more (was 17).',['p2'],{vein:1}],
  ['e5','Bulk Haulers','Ships carry 50% more again (hauls ×1.5), for 50% more supplies.',['d2'],{hold:1.5}],
  ['e6','Core Drilling','Rich veins yield ×1.4.',[],{veinx:1.4}],
  ['d1','Ion Drives','Missions 30% faster.',[],{speed:1.3}],
  ['d2','Long-Range Tanks','Reach 0.45 AU from your station (was 0.3).',[],{reach:0.45}],
  ['d3','Fusion Torches','Missions 60% faster again.',[],{speed:1.6}],
  ['d4','Deep-Space Tugs','Reach 0.65 AU.',['l1'],{reach:0.65}],
  ['d5','Solar Sails','Fuel for each mission −40%.',[],{fuel:0.6}],
  ['d6','Torch Liners','Reach 1 AU, and missions 25% faster again.',[],{reach:1,speed:1.25}],
  ['a1','Second Crew','Two missions at once (was one).',[],{crews:2}],
  ['a2','Autonomous Miners','One robot miner. Leave it on a rock you work: the claim lasts three times as long and the rock sends a trickle home every day.',['e2'],{miners:1}],
  ['a3','Third Crew','Three missions at once.',[],{crews:3}],
  ['a4','Miner Fleet','Three robot miners.',[],{miners:3}],
  ['a5','Night Shift','Four missions at once.',[],{crews:4}],
  ['a6','Research Computers','Research points from every source +25%.',['l3','f3'],{rpx:1.25}],
  ['f1','Ore Smelters','Iron from hauls ×1.25.',[],{iron:1.25}],
  ['f2','Ice Crackers','Ice gives 50% more oil, and twice the water for your colonies.',[],{ice:1.5,water:2}],
  ['f3','Sample Labs','Research points from samples ×2.',[],{samples:2}],
  ['f4','Platinum Exchange','A platinum strike brings 60 more goods.',['p3'],{ptg:60}],
  ['f5','Platinum Mint','A platinum strike adds Culture +1 and Tourism +1 more at home.',[],{ptp:1}],
  ['f6','Fractional Refining','Every haul ×1.25.',[],{all:1.25}],
  ['l1','Claim Beacons','Claims last 10 days (was 7).',[],{days:10}],
  ['l2','Registry Office','Hold 45 claims (was 30).',[],{cap:45}],
  ['l3','Long Leases','Claims last 14 days.',[],{days:14}],
  ['l4','Station Engines','Move your station once, to any rock within reach.',['d3'],{move:1}],
  ['l5','Belt Bureaucracy','Hold 60 claims.',[],{cap:60}],
  ['l6','Perpetual Charter','Claims last 21 days.',[],{days:21}]
].map(([id,n,d,x,fx],i)=>{const b=Math.floor(i/6),t=i%6,T=BT_TIER[t],req=(t?[BT_BR[b][0]+t]:[]).concat(x);return {i,id,b,t,n,d,req,fx,rp:Math.round(T.rp*(BT_RPX[id]||1)),h:T.h,cost:T.cost};});
const BT_RI=Object.fromEntries(BT_RS.map(r=>[r.id,r.i]));
for(const r of BT_RS)r.ri=r.req.map(k=>BT_RI[k]);
const btHas=(m,i)=>Math.floor((m||0)/Math.pow(2,i))%2===1;
const btSet=(m,i)=>btHas(m,i)?m:(m||0)+Math.pow(2,i);
const btCount=m=>{let k=0;for(let i=0;i<BT_RS.length;i++)if(btHas(m,i))k++;return k;};
/* the effects of a set of finished nodes */
function btFx(m){
  const o={types:0,rich:0,roll:0,pt:0,rushx:0,metal:0,yield:1,sift:0,hold:1,vein:0,veinx:1,speed:1,reach:0.3,fuel:1,crews:1,miners:0,slots:1,iron:1,ice:1,water:1,samples:1,ptg:0,ptp:0,all:1,days:7,cap:30,move:0,rpx:1};
  for(const r of BT_RS){if(!btHas(m,r.i))continue;for(const [k,v] of Object.entries(r.fx)){
    if(['types','rich','pt','rushx','sift','vein','move','ptp'].includes(k))o[k]=1;
    else if(['roll','metal','ptg'].includes(k))o[k]+=v;
    else if(['yield','hold','veinx','speed','fuel','iron','ice','water','samples','all','rpx'].includes(k))o[k]*=v;
    else o[k]=Math.max(o[k],v);}}
  return o;
}
/* drop finished nodes whose prerequisites are missing (a malformed or edited record) */
function btPrune(m){let ch=true;while(ch){ch=false;for(const r of BT_RS)if(btHas(m,r.i)&&r.ri.some(j=>!btHas(m,j))){m-=Math.pow(2,r.i);ch=true;}}return m;}

/* ── missions ── "<rock>.<launch minute>.<one-way minutes>.<roll modifier>.<claim days>.<flags>[.<outcome>]",
   numbers in base 36 (the modifier in decimal), joined by ','. Flags: d a robot miner stays, s sifting rigs,
   k shaped charges, x rush detection. The outcome (r rubble, o ore, i ice, v rich vein, p platinum, j claimed
   by another nation) is written by the owner when the ship comes home; until then every viewer computes it. */
const BT_MRE=/^([0-9a-z]{1,4})\.([0-9a-z]{1,6})\.([0-9a-z]{1,4})\.(-?\d{1,2})\.([0-9a-z]{1,2})\.([dskx]{0,4})(?:\.([roivpj]))?$/,BT_MMAX=120;
const btEncM=list=>list.map(q=>q.x.toString(36)+'.'+q.tm.toString(36)+'.'+q.T.toString(36)+'.'+q.m+'.'+q.cd.toString(36)+'.'+q.fl+(q.o?'.'+q.o:'')).join(',');
const BT_DM=new Map();
function btDecM(s){
  if(!s)return [];const hit=BT_DM.get(s);if(hit!==undefined)return hit;let res=[];
  for(const e of s.split(',')){const m=BT_MRE.exec(e);if(!m){res=null;break;}const x=parseInt(m[1],36),tm=parseInt(m[2],36),T=parseInt(m[3],36),cd=parseInt(m[5],36),md=+m[4];
    if(!(x<BT_N)||!(T>=10&&T<=10080)||!(cd>=1&&cd<=63)||md<-9||md>20){res=null;break;}
    const t0=BT_EP+tm*BT_MIN,ta=t0+T*BT_MIN,th=ta+BT_MINE_H*3600e3+T*BT_MIN;res.push({x,tm,T,m:md,cd,fl:m[6],o:m[7]||'',t0,ta,th});if(res.length>BT_MMAX){res=null;break;}}
  if(BT_DM.size>6000)BT_DM.clear();BT_DM.set(s,res);return res;
}

/* ── the saved field, checked ── anything malformed in the voyage drops the whole field; a bad station drops the
   station and its missions; bad research is reset */
function btNorm(d){
  if(!d||typeof d!=='object'||Array.isArray(d))return null;
  const now=Date.now(),fin=v=>typeof v==='number'&&isFinite(v),int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  if(!fin(d.v)||d.v<1.75e12||d.v>now+DAY)return null;
  const o={v:d.v,d:int(d.d,0,2)?d.d:1};
  if(typeof d.nm==='string'&&d.nm.trim())o.nm=d.nm.replace(/\s+/g,' ').trim().slice(0,24);
  if(typeof d.ev==='string'&&/^[0-2_]{0,12}$/.test(d.ev))o.ev=d.ev;
  if(int(d.st,0,BT_N-1)&&fin(d.sa)&&d.sa>=d.v+BT_VOY-BT_MIN&&d.sa<=now+DAY){o.st=d.st;o.sa=d.sa;
    if(Array.isArray(d.mv)&&fin(d.mv[0])&&d.mv[0]>=d.sa&&d.mv[0]<=now+DAY&&int(d.mv[1],0,BT_N-1))o.mv=[d.mv[0],d.mv[1]];
    if(typeof d.m==='string'&&d.m.length<=3200&&/^[0-9a-z.,\-]*$/.test(d.m)){const M=btDecM(d.m);if(M&&M.every(q=>q.t0>=d.sa-BT_MIN))o.m=d.m;}
    if(fin(d.hw))o.hw=clamp(d.hw,0,now+DAY);
    if(Array.isArray(d.rn))o.rn=d.rn.filter(r=>Array.isArray(r)&&int(r[0],0,BT_N-1)&&typeof r[1]==='string'&&r[1].trim()).slice(0,6).map(r=>[r[0],r[1].replace(/\s+/g,' ').trim().slice(0,24)]);}
  if(int(d.rd,0,Math.pow(2,36)-1))o.rd=btPrune(d.rd);
  if(Array.isArray(d.rq))o.rq=d.rq.filter(q=>Array.isArray(q)&&int(q[0],0,BT_RS.length-1)&&fin(q[1])&&fin(q[2])&&q[2]>q[1]&&q[2]-q[1]<=10*DAY&&q[1]>=d.v-BT_MIN&&q[1]<=now+DAY&&!btHas(o.rd,q[0])).slice(0,2).map(q=>[q[0],q[1],q[2]]);
  if(fin(d.rp))o.rp=clamp(d.rp,-1e5,1e6);if(fin(d.ra))o.ra=clamp(d.ra,d.v,now+DAY);
  if(Array.isArray(d.rl))o.rl=d.rl.filter(q=>Array.isArray(q)&&int(q[0],0,BT_RS.length-1)&&fin(q[1])).slice(-8).map(q=>[q[0],q[1]]);
  return o;
}
NORM_HOOKS.push((n,d)=>{const v=btNorm(d&&d.belt);if(v)n.belt=v;else delete n.belt;});
/* the shared snapshot keeps every region's belt data (G's spKeep is called for each record in connect()) */
spKeep=(f=>function(a,raw){const r=f.apply(this,arguments);try{btKeep(a,raw);}catch(e){}return r;})(spKeep);
function btKeep(a,raw){
  if(!a||!raw||!raw.belt)return;const v=btNorm(raw.belt);if(!v)return;a.bt=v;
  if(!a.col)try{a.col=nationColor(raw);}catch(e){a.col='#57A6DE';}
  if(!a.fl)try{a.fl=Array.isArray(raw.flag&&raw.flag.c)?raw.flag.c.slice(0,3).map(c=>safeColor(c,'#888888')):[];}catch(e){a.fl=[];}
}
/* ───────── the shared belt: every record's voyage, station and missions, replayed in time order ───────── */
function btRecs(){
  const out=[],me=myId(),all=S.worldAll||{};
  if(S.mode!=='local')for(const id of Object.keys(all)){if(id===S.uid||id===me)continue;const a=all[id];if(!a||!a.bt)continue;out.push({id,name:a.name||'A nation',reg:a.reg,col:a.col||'#57A6DE',fl:a.fl||[],bt:a.bt,u:a.t||0});}
  if(BT.extra)for(const r of BT.extra)out.push(r);
  const n=S.nation;if(n&&n.belt&&!n.npc)out.push({id:me,name:n.name,reg:n.reg||REG.id,col:nationColor(n),fl:((n.flag&&n.flag.c)||[]).slice(0,3),bt:n.belt,me:true,u:n.updatedAt||0});
  return out.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}
/* the station's rock at time t (after a relocation, the new one) */
function btStAt(bt,t){if(!bt||!(bt.st>=0)||t<bt.sa)return -1;return bt.mv&&t>=bt.mv[0]?bt.mv[1]:bt.st;}
const btArr=bt=>bt?bt.v+BT_VOY:0;
const btShip=bt=>bt&&bt.nm?bt.nm:'Belt Expedition';
const btD20=(id,x,tm)=>1+hash(id+':'+x+':'+tm)%20;
/* the roll's outcome: rubble, ore (silicate, metallic), ice (carbonaceous, icy), a rich vein or a platinum strike */
function btOutcome(x,d20,E,fl){const A=btAst(),ty=A.ty[x];if(d20===1||E<=(fl.includes('s')?4:6))return 'r';if(ty===2&&A.pt[x]&&(d20===20||E>=21))return 'p';if(E>=(fl.includes('k')?16:17))return 'v';return ty===0||ty===3?'i':'o';}
const BT_OUT={r:'rubble',o:'ore',i:'ice',v:'a rich vein',p:'a platinum strike',j:'claimed by another nation'};
function btRgb(c){try{const h=safeColor(c,'#57A6DE');return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}catch(e){return [87,166,222];}}

/* The shared result: claims (owner and lapse per rock), rushes, strikes and renamed rocks. Missions are applied
   at their arrival minute, ties by nation id and then mission order: a rock held by another nation's live claim
   (or anyone's station) cannot be worked ("jumped"); a worked rock is claimed for the claim days frozen at launch
   (three times as long with a robot miner left on it); a nation at its claim limit keeps the haul but gains no
   claim. A platinum strike starts a 48-hour rush around its rock unless one is already running there.
   Every mission is one event in a queue sorted once; as time passes only the newly arrived ones are applied, and a
   snapshot that only appends future missions (or writes back outcomes already computed) is merged into the queue
   without a replay. Anything else replays from the start. */
function btWorld(now){
  now=now||Date.now();const M=BT.m,wa=S.worldAll,na=S.nation;
  if(M.W&&M.wa===wa&&M.na===na&&M.ex===BT.extra&&M.v===BT.ver){if(now>=M.W.next)btRun(M.W,now);return M.W;}
  const recs=btRecs();M.wa=wa;M.na=na;M.ex=BT.extra;
  if(M.W&&M.v===BT.ver){const t0=performance.now();if(btIncr(M.W,recs)){btRun(M.W,now);M.W.inc=performance.now()-t0;return M.W;}}
  M.v=BT.ver;const t0=performance.now();M.W=btBuild(recs);btRun(M.W,now);M.W.ms=performance.now()-t0;M.W.full=(M.W.full||0)+1;return M.W;
}
/* a mission as the replay sees it: the decoded fields, its order, its nation and its result */
const btMi=(q,j,a)=>({x:q.x,tm:q.tm,T:q.T,m:q.m,cd:q.cd,fl:q.fl,o:q.o,t0:q.t0,ta:q.ta,th:q.th,j,a,res:null});
function btAddNat(W,r){
  const bt=r.bt,a={i:W.nats.length,id:r.id,name:r.name,reg:r.reg,col:r.col,rgb:btRgb(r.col),fl:r.fl,me:!!r.me,rec:r,bt,ms:[],cs:new Set(),fx:btFx(bt.rd),strikes:[]};
  if(bt.st>=0){a.ms=(btDecM(bt.m)||[]).map((q,j)=>btMi(q,j,a));
    const iv=bt.mv?[[bt.st,bt.sa,bt.mv[0]],[bt.mv[1],bt.mv[0],Infinity]]:[[bt.st,bt.sa,Infinity]];for(const [x,f,t] of iv){let L=W.stIv.get(x);if(!L)W.stIv.set(x,L=[]);L.push([a.i,f,t]);}}
  W.nats.push(a);W.byId[r.id]=a;return a;
}
function btBuild(recs){
  const N=BT_N,W={nats:[],byId:{},own:new Int32Array(N).fill(-1),lapse:new Float64Array(N),drone:new Uint8Array(N),rushes:[],strikes:[],names:new Map(),stIv:new Map(),q:[],qi:0,live:[],t:-Infinity,next:-Infinity,ver:++BT.ver2||(BT.ver2=1)};
  for(const r of recs)btAddNat(W,r);
  /* one sort: arrival minute, then the order of nations (by id) and missions */
  const ev=[];for(const a of W.nats)for(const q of a.ms)ev.push(q);
  const keys=new Float64Array(ev.length);for(let k=0;k<ev.length;k++)keys[k]=Math.floor((ev[k].ta-BT_EP)/BT_MIN)*4194304+k;keys.sort();
  W.q=Array.from(keys,k=>ev[k%4194304]);return W;
}
const btEvCmp=(p,q)=>Math.floor((p.ta-BT_EP)/BT_MIN)-Math.floor((q.ta-BT_EP)/BT_MIN)||(p.a.id<q.a.id?-1:p.a.id>q.a.id?1:0)||p.j-q.j;
/* apply every event that has arrived by now */
function btRun(W,now){
  let k=W.qi,ch=false;while(k<W.q.length&&W.q[k].ta<=now){btApply(W,W.q[k].a,W.q[k]);k++;ch=true;}
  if(k>2000){W.q=W.q.slice(k);k=0;}W.qi=k;W.t=Math.max(W.t,now);W.next=k<W.q.length?W.q[k].ta:Infinity;
  if(ch){W.ver=++BT.ver2;btNames(W);}
}
function btApply(W,a,mi){
  const x=mi.x,t=mi.ta,own=W.own,lapse=W.lapse,drone=W.drone;
  if(W.live.length&&W.live.some(R=>R.end<=t))W.live=W.live.filter(R=>R.end>t);
  const L=W.stIv.get(x);if(L&&L.some(([i,f,to])=>i!==a.i&&t>=f&&t<to)){mi.res={j:1,o:'j'};return;}
  if(own[x]>=0&&own[x]!==a.i&&lapse[x]>t){mi.res={j:1,o:'j',by:own[x]};return;}
  let rush=null;for(const R of W.live){if(btWithin(x,R.x,t,BT_RUSH_R)){rush=R;break;}}
  const rb=rush?(mi.fl.includes('x')?5:3):0,d20=btD20(a.id,x,mi.tm),o=/^[roivp]$/.test(mi.o)?mi.o:btOutcome(x,d20,d20+mi.m+rb,mi.fl);
  const res=mi.res={o,d20,rb,rush},mine=own[x]===a.i&&lapse[x]>t;
  if(!mine&&a.cs.size>=a.fx.cap)for(const y of [...a.cs])if(!(own[y]===a.i&&lapse[y]>t))a.cs.delete(y);
  if(!mine&&a.cs.size>=a.fx.cap)res.nc=1;
  else{let dr=mine&&drone[x]?1:0;if(!dr&&mi.fl.includes('d')&&a.fx.miners>0){let used=0;for(const y of a.cs)if(own[y]===a.i&&lapse[y]>t&&drone[y])used++;if(used<a.fx.miners)dr=1;}
    a.cs.add(x);own[x]=a.i;lapse[x]=t+mi.cd*(dr?3:1)*DAY;drone[x]=dr;res.cl=1;res.dr=dr;}
  if(o==='p'){const S0={x,t,a:a.i,mi,ship:btShip(a.bt)};W.strikes.push(S0);a.strikes.push(S0);
    if(!rush){const R={x,t,end:t+BT_RUSH_H*3600e3,a:a.i,ship:btShip(a.bt)};W.rushes.push(R);W.live.push(R);}}
}
/* renamed rocks: the first nation to strike platinum on a rock may name it */
function btNames(W){const names=new Map();for(const s of W.strikes){if(names.has(s.x))continue;const a=W.nats[s.a],r=(a.bt.rn||[]).find(q=>q[0]===s.x);if(r)names.set(s.x,{nm:r[1],by:a.i});}W.names=names;}
/* a new snapshot: merge it if it only adds future missions, new nations with only future missions, or outcomes
   written back as computed; otherwise false (replay) */
function btIncr(W,recs){
  const seen=new Set(),todo=[];
  for(const r of recs){const a=W.byId[r.id];seen.add(r.id);
    if(!a){if(r.bt.st>=0&&(btDecM(r.bt.m)||[]).some(q=>q.ta<=W.t))return false;todo.push([0,r]);continue;}
    const o=a.bt,n=r.bt;if(o===n){todo.push([2,a,r]);continue;}
    if(o.v!==n.v||o.d!==n.d||o.st!==n.st||o.sa!==n.sa||String(o.mv||'')!==String(n.mv||'')||(o.rd||0)!==(n.rd||0)||(o.st>=0)!==(n.st>=0))return false;
    if((o.m||'')!==(n.m||'')){const M=btDecM(n.m)||[];if(M.length<a.ms.length)return false;
      for(let j=0;j<a.ms.length;j++){const p=a.ms[j],q=M[j];if(p.x!==q.x||p.tm!==q.tm||p.T!==q.T||p.m!==q.m||p.cd!==q.cd||p.fl!==q.fl)return false;if(p.o!==q.o&&p.res&&!(q.o===p.res.o||(q.o==='j'&&p.res.j)))return false;if(p.o!==q.o&&!p.res&&p.ta<=W.t)return false;}
      for(let j=a.ms.length;j<M.length;j++)if(M[j].ta<=W.t)return false;
      todo.push([1,a,r,M]);}else todo.push([2,a,r]);}
  for(const id in W.byId)if(!seen.has(id))return false;
  const add=[];
  for(const [k,a,r,M] of todo){
    if(k===0){const b=btAddNat(W,a);for(const q of b.ms)add.push(q);continue;}
    a.rec=r;a.bt=r.bt;a.name=r.name;a.me=!!r.me;a.fl=r.fl;if(a.col!==r.col){a.col=r.col;a.rgb=btRgb(r.col);}
    if(k===1){for(let j=0;j<a.ms.length;j++)a.ms[j].o=M[j].o;for(let j=a.ms.length;j<M.length;j++){const q=btMi(M[j],j,a);a.ms.push(q);add.push(q);}}}
  if(add.length){const rest=W.q.slice(W.qi).concat(add);rest.sort(btEvCmp);W.q=rest;W.qi=0;W.next=rest.length?rest[0].ta:Infinity;}
  btNames(W);W.ver=++BT.ver2;return true;
}
const btMe=W=>(W||btWorld()).byId[myId()]||null;
/* a rock's live owner at time t, or null */
function btOwner(W,x,t){const i=W.own[x];return i>=0&&W.lapse[x]>(t||Date.now())?W.nats[i]:null;}
/* whose station is on this rock now */
function btStOn(W,x,t){const L=W.stIv.get(x);if(!L)return null;t=t||Date.now();const e=L.find(([i,f,to])=>t>=f&&t<to);return e?W.nats[e[0]]:null;}
/* per nation now: live claims, robot miners at work, missions out (memoised to the minute) */
function btNow(W,a,now){
  now=now||Date.now();const k=Math.floor(now/BT_MIN);if(a._k===k&&a._v===W.ver)return a._n;
  const cl=[];for(const y of a.cs)if(W.own[y]===a.i&&W.lapse[y]>now)cl.push(y);
  const out=a.ms.filter(q=>q.t0<=now&&q.th>now),dr=cl.filter(y=>W.drone[y]).length;
  cl.sort((p,q)=>W.lapse[p]-W.lapse[q]);a._k=k;a._v=W.ver;return a._n={cl,dr,out};
}
/* is rock x within R of rock y at time t? A cheap bound from the orbits rules most pairs out first (it never
   rules out a pair the exact distance would accept, so the result is the same) */
function btWithin(x,y,t,R){
  const A=btAst(),ax=A.a[x],ay=A.a[y],ex=A.e[x]*ax,ey=A.e[y]*ay;if(Math.abs(ax-ay)-ex-ey>=R)return false;
  const dt=t-BT_EP;let d=Math.abs(((A.ph[x]+A.mo[x]*dt)-(A.ph[y]+A.mo[y]*dt))%6.283185307179586);if(d>3.141592653589793)d=6.283185307179586-d;
  const rm=Math.min(ax-ex,ay-ey);if((d>=1.5707963267948966?rm:rm*Math.sin(d))>=R)return false;
  return btDist(x,y,t)<R;
}
/* active rushes at time t, with their centre */
function btRushes(W,t){t=t||Date.now();return W.rushes.filter(R=>R.t<=t&&R.end>t);}
function btInRush(W,x,t){for(const R of btRushes(W,t))if(btDist(x,R.x,t)<BT_RUSH_R)return R;return null;}
/* ───────── the Belt Expedition: access, launch, the voyage's events, arrival ───────── */
const BT_LAUNCH={iron:300,oil:300,goods:300,food:200};
/* a finished Olympus Spaceport (G's Mars building 'os') opens the belt */
function btPort(n,now){const col=n&&n.sp&&n.sp.mars?spColony(SPB.mars,n.sp.mars,n.sp.tf):null;const b=col&&col.blds.find(b=>b.k==='os');return b&&b.d<=(now||Date.now())?b.d:0;}
const btReady=(n,now)=>!!n&&!n.npc&&(!!(n.belt)||!!btPort(n,now));
function btLaunchProblem(n,now){
  if(!n)return 'Found a nation first.';if(n.belt)return 'Your Belt Expedition has already launched.';
  if(!btPort(n,now))return 'Finish the Olympus Spaceport in your Mars colony first.';
  const miss=lacking(BT_LAUNCH,stockNow(n,now));if(miss.length)return 'Your stockpile is short of '+list(miss)+'.';return '';
}
function btLaunch(d){
  const p=btLaunchProblem(S.nation);if(p){S.btMsg=p;btRefresh();return false;}
  const n=clone(S.nation),now=Date.now(),st=stockNow(S.nation,now);for(const r of RES)st[r]-=BT_LAUNCH[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.belt={v:now,d:clamp(d|0,0,2),ev:'',rd:0,rq:[],rp:0,ra:now};S.btMsg='';commit(n);render();
  toast(`The Belt Expedition has left Mars for ${BT_DEST[n.belt.d].n}. ${BT_VOY_D} days to go: research now, mine on arrival.`);return true;
}
/* while the ship is out, half of the Mars colony's exports go to provisioning it */
function btProvision(n,now){now=now||Date.now();if(!n||!n.belt||now>=btArr(n.belt)||!n.sp||!n.sp.mars)return {};const a=spIncome({sp:{mars:n.sp.mars,tf:n.sp.tf}},now),o={};for(const r in a)o[r]=-a[r]/2;return o;}

/* the voyage's events: every two to three weeks, a small choice. Choice 0 is always the quiet one, taken by
   the crew if no one at home answers before the next event. Morale points lift every roll by 1 at 3 or more. */
const BT_SHIPS=['Lucky Otter','Reasonable Doubt','Second Breakfast','Quiet Ambition','Small Print','Good Intentions','Public Spirit','Further Notice','Measured Response','Brave Committee','Fair Weather','Plain Sailing','Tea Interval','Long Lunch','Steady Hand','Kind Regards','Spare Moment','Due Diligence','Polite Request','Silver Lining','Prudent Reserve','Open Question','Firm Handshake','Clean Slate','Happy Medium','Rising Damp','Ample Margin','Stout Fellow','Mild Surprise','Point of Order'];
const BT_EV={
  name:{t:'The crew votes on the ship’s name',d:'Three names made the shortlist. The crew will paint whichever wins on the hull, by hand, in the airlock.'},
  storm:{t:'A micrometeoroid storm',d:'Grit at forty kilometres a second rattles the hull for six hours.',ch:[['Ride it out behind the water tanks','The tanks are dented. The crew is fine.',{}],['Send a team out to patch the shielding','Brave, tidy work. Morale rises.',{mo:1}],['Collect the dust for the lab','Forty grams of primordial grit, catalogued lovingly. Research +25.',{rp:25}]]},
  birthday:{t:'A birthday on board',d:'It is the chief engineer’s birthday, the first anyone has had this far from home.',ch:[['A card, signed by everyone','The card is passed round twice.',{}],['Bake a cake from the emergency rations','It is mostly custard powder. Nobody minds. Morale rises.',{mo:1}],['A broadcast from the head of state','It is played twice. Happiness rises a little at home.',{fx:{happy:0.5}}]]},
  stow:{t:'A stowaway',d:'A stowaway is found in the cargo hold: {X}.',X:['the ship’s cat, apparently on purpose','a junior tax inspector, with forms','a reporter from the Daily Dispatch','a retired geologist who “just wanted one more field trip”'],ch:[['Write a stiff letter home','The letter is very stiff indeed.',{}],['Sign them on as crew','Morale rises.',{mo:1}],['Put them to work in the lab','Research +20.',{rp:20}]]},
  signal:{t:'A strange signal',d:'The radio picks up a repeating pattern of pulses from somewhere in the outer belt.',J:['an advert for floor polish from a 1970s probe','someone’s garage door opener, left on since 1988','last month’s Dispatch horoscope, which was right','a weather balloon with ideas above its station'],ch:[['Log it and carry on','It goes in the log under “odd”.',{}],['Decode it','It is {J}. Research +5, and the Dispatch has a field day.',{rp:5}]]},
  tea:{t:'The tea is running low',d:'Someone miscounted the tea. There are nine weeks of voyage left and four weeks of tea.',ch:[['Ration it, sternly','Sternness prevails.',{}],['Grow mint in the hydroponics bay','Morale rises, and the botanists learn things. Research +5.',{mo:1,rp:5}],['Ask home for an emergency shipment','30 goods from your stockpile. Morale rises.',{mo:1,st:{goods:30}}]]},
  post:{t:'Mail from home',d:'A bundle of letters and newspapers catches up with the ship, three weeks late.',ch:[['Read it aloud at dinner','Everyone has opinions about the football.',{}],['Hold a quiz on the news','Research +10.',{rp:10}]]},
  drill:{t:'A cracked drill bit',d:'A test run cracks the best drill bit on board.',ch:[['Make do with the spare','The spare is fine. Mostly.',{}],['Redesign it in the workshop','Research +30.',{rp:30}],['Order a new one from home','40 iron from your stockpile. Morale rises.',{mo:1,st:{iron:40}}]]}
};
const BT_EVK=['storm','birthday','stow','signal','tea','post','drill'];
/* the schedule: the name vote first (day 12 to 18), then one event every 14 to 21 days until five days before arrival */
function btEvents(bt,id){
  if(!bt)return [];const key=bt.v+'|'+id;BT.evm=BT.evm||new Map();let L=BT.evm.get(key);
  if(!L){L=[];const ord=BT_EVK.slice().sort((a,b)=>hash(id+a)-hash(id+b));let day=12+6*spH(hash(id),1,BT_SEED),k=0;
    while(day<BT_VOY_D-5){const kd=k?ord[(k-1)%ord.length]:'name';L.push({i:k,k:kd,t:bt.v+day*DAY});day+=14+7*spH(hash(id),k+2,BT_SEED);k++;}
    if(BT.evm.size>400)BT.evm.clear();BT.evm.set(key,L);}
  return L.map((e,j)=>{const c=bt.ev&&/[0-2]/.test(bt.ev[j]||'')?+bt.ev[j]:null,end=j+1<L.length?L[j+1].t:btArr(bt);return Object.assign({},e,{end,c,eff:c!=null?c:Date.now()>=end?0:null});});
}
function btEvDef(e,id){
  const D=BT_EV[e.k],u=hash(id+':'+e.k+':'+e.i);
  if(e.k==='name'){const pick=[];for(let q=0;pick.length<3&&q<20;q++){const s=BT_SHIPS[hash(id+'ship'+q)%BT_SHIPS.length];if(!pick.includes(s))pick.push(s);}return {t:D.t,d:D.d,ch:pick.map(s=>[`The ${s}`,`The ${s} it is.`,{nm:s}])};}
  const X=D.X?D.X[u%D.X.length]:'',J=D.J?D.J[(u>>>4)%D.J.length]:'';
  return {t:D.t,d:D.d.replace('{X}',X),ch:D.ch.map(([a,b,f])=>[a,b.replace('{J}',J),f])};
}
function btMorale(bt,id){let m=0;for(const e of btEvents(bt,id)){if(e.eff==null)continue;const f=btEvDef(e,id).ch[e.eff];if(f&&f[2].mo)m+=f[2].mo;}return m;}
/* what a choice's cost asks for that the stockpile does not hold, in words ('' when it is all there) */
function btEvLack(n,cost,now){const st=stockNow(n,now||Date.now());const short=RES.filter(r=>(cost[r]||0)>(st[r]||0));return short.length?list(short.map(r=>Math.floor(st[r]||0)+' '+resName(r))):'';}
function btEvChoose(j,c){
  const n=S.nation,bt=n&&n.belt;if(!bt)return false;const now=Date.now(),e=btEvents(bt,myId())[j];if(!e||e.t>now||now>=e.end||e.c!=null)return false;
  const D=btEvDef(e,myId()),ch=D.ch[c];if(!ch)return false;const f=ch[2];
  /* a choice that costs stock needs it: once it took what there was and gave its morale anyway */
  if(f.st){const lack=btEvLack(n,f.st,now);if(lack){toast(`That needs ${costText(f.st)}. You have ${lack}.`);return false;}}
  const n2=clone(n),b=n2.belt;
  let ev=(b.ev||'').split('');while(ev.length<=j)ev.push('_');ev[j]=String(c);b.ev=ev.join('');
  if(f.nm)b.nm=f.nm;if(f.rp){b.rp=btRP(n,now)+f.rp;b.ra=now;}
  if(f.st){const st=stockNow(n,now);for(const r in f.st)st[r]=Math.max(0,st[r]-f.st[r]);n2.stock=roundStock(st);n2.stockAt=now;n2._stockSet=true;}
  if(f.fx)applyEffects(n2,f.fx);
  commit(n2);toast(ch[1]);return true;
}

/* ── arrival ── the ship parks at its destination radius; the station may be founded on any of the rocks near it */
function btCands(bt,now){now=now||Date.now();const s=btShipAt(bt.v,bt.d,now),W=btWorld(now);return btNear(s.x,s.y,0.16,now,40).filter(([,x])=>!btStOn(W,x,now)).slice(0,12).map(([d,x])=>({x,d}));}
function btFoundProblem(x){const n=S.nation,bt=n&&n.belt,now=Date.now();if(!bt)return 'Launch the Belt Expedition first.';if(now<btArr(bt))return `The ship arrives in ${fmtWait(btArr(bt)-now)}.`;if(bt.st>=0)return 'Your station is already founded.';
  if(!btCands(bt,now).some(c=>c.x===x))return 'Choose one of the rocks near your ship.';return '';}
function btFound(x){const p=btFoundProblem(x);if(p){S.btMsg=p;btRefresh();return false;}const n=clone(S.nation),now=Date.now();n.belt.st=x;n.belt.sa=now;n.belt.hw=now;if(!n.belt.nm)n.belt.nm=btEvDef({k:'name',i:0},myId()).ch[0][2].nm;
  S.btMsg='';S.btSel=null;commit(n);render();toast(`${btName(x,btWorld())} is home: your belt station is founded. Choose a rock to mine.`);return true;}


/* ───────── the chat: a pinned line and duels (19 December 2026; the owner picked 9 and 11 of that day's chat ideas) ─────────
   The server keeps both (functions/regionchat.js, rcPin and rcDuel; docs/region-chat.md › A pinned line and duels).
   - A pinned line: each chat may have one line pinned above its lines (rcpin/<chat>/chat/now), set by Edictum staff in
     any chat and by a region's Delegate in its region's own chat. While the drawer is open, the shown chat's pin is
     listened to (RGP: on, the chat followed; pin, its record) and a bar above the lines shows it; a tap goes to the line.
     The line's menu says Pin to the top (Unpin, on the pinned line) to those who may, and the bar has an Unpin button.
   - A duel: Edict, Army, Gold, best of three, called from the writing box's + menu (Duel) or with /duel; words that
     @mention one nation make it that nation's alone. The line carries the duel (du). Its card, its buttons, its clock
     and the bar's look are a lazy page (game/lazy/chatduel.js), fetched the first time a duel or a pin is drawn.
   This part keeps what must work before then: the line's du, the + menu's item, the menu's pin item, the listener, and
   the challenger told when the duel is taken up while the drawer is shut. RGD: the player's own pick in each duel (mine:
   {line: {n: the round, k}}, which the server never shows them back), what each duel was when last heard (st), the
   deadlines already asked about (tk), the duel being acted on (busy). */
const RGP={on:'',unsub:null,pin:null};
const RGD={mine:Object.create(null),st:Object.create(null),tk:Object.create(null),busy:'',ld:false};
const RGD_SVG='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 3.5 15.5 14M19 3.5 8.5 14M5 3.5h3M5 3.5v3M19 3.5h-3M19 3.5v3M7.4 12.4l4.2 4.2M16.6 12.4l-4.2 4.2M9.2 15.4l-3.7 3.7M14.8 15.4l3.7 3.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
/* the module, once it has come; asked for (once) the first time it is needed, and the chat drawn again when it comes */
function rgdMod(){
  const m=LZ.mods.chatduel;if(m)return m;
  if(!RGD.ld&&!LZ.bad.chatduel){RGD.ld=true;lzLoad('chatduel').then(()=>{RGD.ld=false;rgcPaintFor(rgcTab());rgpPaint();},()=>{RGD.ld=false;});}
  return null;
}
/* a duel can be called from the shown tab: the region's chat, the World chat or the French chat, by a nation that may write */
function rgdCan(){if(OBS||PV||!S.nation)return false;const t=rgcTab();return (t==='region'||t==='world'||t==='fr')&&!rgcWrite();}
/* the chat the shown tab reads, for its pin: the region's (the one followed), or a shared chat that is on; '' elsewhere */
function rgpChat(){const t=rgcTab();if(t==='region')return RGC.reg||'';const W=rgsOf(t);return W&&W.on?W.reg:'';}
/* may this player pin (or unpin) a line here: staff in any chat; the Delegate in its own region's chat, unless staff's
   pin stands (the server says the same) */
function rgpMay(m){
  if(OBS||PV||!S.db||!S.nation||m&&(m.hd||m.sys||m.ally))return false;
  const k=rgpChat();if(!k)return false;if(rgcMod())return true;
  if(k!==REG.id||rgcAway()||rgsOf(rgcTab())||RGP.pin&&RGP.pin.st)return false;
  try{return !!asmMeD(asmState(Date.now()));}catch(e){return false;}
}
/* the shown chat's pin, listened to while the drawer is open */
function rgpSync(){
  const k=RGC.open&&S.db&&rgcOn()?rgpChat():'';
  if(k===RGP.on&&(RGP.unsub||!k))return;
  if(RGP.unsub)try{RGP.unsub();}catch(e){}
  RGP.unsub=null;RGP.on=k;RGP.pin=null;
  if(k)try{RGP.unsub=S.db.doc('rcpin/'+k+'/chat/now').as('chat.pin').onSnapshot(s=>{if(RGP.on!==k)return;const v=s&&s.exists?s.data()||{}:null;RGP.pin=v&&typeof v.id==='string'?v:null;rgpPaint();if(RGC.menu)rgcPaint();},()=>{if(RGP.on===k){RGP.pin=null;rgpPaint();}});}catch(e){}
  rgpPaint();
}
/* the bar above the lines: the pin of the chat shown (the chat's time-to-live takes it with its line) */
function rgpPaint(){
  const d=RGC.dock;if(!d)return;let el=d.querySelector('#rgc-pin');
  const p=RGP.pin,show=!!p&&RGC.open&&!!RGP.on&&RGP.on===rgpChat();
  const L=show?rgdMod():null;
  if(!L){if(el){el.hidden=true;el.innerHTML='';}return;}
  if(!el){const b=d.querySelector('#rgc-body');if(!b)return;el=document.createElement('div');el.id='rgc-pin';el.className='rgp';b.parentNode.insertBefore(el,b);}
  const h=L.pin(p);if(el.innerHTML!==h)el.innerHTML=h;el.hidden=false;
}
/* a line keeps its duel as the server wrote it; the module reads it with care (chatduel.js, of) */
rgcLineOf=(f=>function(d,w){const o=f.apply(this,arguments);try{const v=d.data()||{};if(v.du&&typeof v.du==='object'&&!Array.isArray(v.du))o.du=v.du;}catch(e){}return o;})(rgcLineOf);
/* a duel's line: its words, then its card (or a word while the card's code comes) */
rgcBody=(f=>function(m,nm){
  if(!m||!m.du||m.hd||m.cd||m.im||m.gf)return f.apply(this,arguments);
  const L=rgdMod();
  return `<div class="rgc-xc">${m.x?f.apply(this,arguments):''}${L?L.card(m,nm):`<p class="rgd-wait">${RGD_SVG}A duel: Edict, Army, Gold${LZ.bad.chatduel?'. It could not be shown: reload the game to see it.':'…'}</p>`}</div>`;
})(rgcBody);
/* the line's menu: Pin to the top, or Unpin, after the reactions */
rgcLine=(f=>function(m){
  let h=f.apply(this,arguments);
  try{if(m&&RGC.menu===m.id&&!m.sys&&!m.ally&&rgpMay(m)){const on=!!RGP.pin&&RGP.pin.id===m.id;
    h=h.replace(/(<div class="rgc-menu" role="menu">(?:<div class="rgc-rxp"[\s\S]*?<\/div>)?)/,`$1<button type="button" role="menuitem" data-rgc="${on?'unpin':'pin'}" data-id="${esc(m.id)}">${on?'Unpin':'Pin to the top'}</button>`);}}catch(e){}
  return h;
})(rgcLine);
rgcPaint=(f=>function(){const r=f.apply(this,arguments);try{rgpSync();const L=LZ.mods.chatduel;if(L&&RGC.open)L.after();}catch(e){}return r;})(rgcPaint);
rgcOpen=(f=>function(){const r=f.apply(this,arguments);try{rgpSync();}catch(e){}return r;})(rgcOpen);
/* the challenger, with the drawer shut, is told when the duel is taken up */
function rgdHeard(list){
  const me=myId();if(!me||!Array.isArray(list))return;
  for(const m of list){const u=m.du;if(!u||typeof u!=='object')continue;
    const was=RGD.st[m.id];RGD.st[m.id]=String(u.s||'');
    if(was==='open'&&u.s==='on'&&m.a===me&&!RGC.open)toast(`${String(u.bn||'A nation').slice(0,80)} took up your duel. Open the chat to choose: Edict, Army or Gold.`);}
}
rgcHear=(f=>function(){const r=f.apply(this,arguments);try{rgdHeard(RGC.list);}catch(e){}return r;})(rgcHear);
rgwHear=(f=>function(qs,C){const r=f.apply(this,arguments);try{rgdHeard((C||RGW).list);}catch(e){}return r;})(rgwHear);
/* /duel, or /duel @Name: a duel, with the words after it (rgcSend) */
RGC_CMDS.push(['/duel','a duel of Edict, Army, Gold; /duel @name challenges one nation']);
rgcCmd=(f=>function(x){
  const m=/^\/duel(?:\s+(.*))?$/i.exec(String(x||'').trim());if(!m)return f.apply(this,arguments);
  if(!rgdCan())return {err:'Duels are called in the region chat, the World chat and the French chat.'};
  return {du:true,x:(m[1]||'').trim()};})(rgcCmd);
async function rgpSet(id,off){
  const k=rgpChat();if(!k||!id)return;RGC.menu='';rgcPaint();
  try{await rgcCivic({op:'rcPin',reg:k,...(off?{off:true}:{id})});toast(off?'The line is no longer pinned.':'The line is pinned above the chat.');}
  catch(e){toast(alErrText(e));}
}
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-rgc="duel"],[data-rgc="pin"],[data-rgc="unpin"],[data-rgc="pin-go"]');if(!el)return;
  const a=el.dataset.rgc,id=el.dataset.id||'';
  if(a==='duel'){if(!rgdCan())return;RGC.duOut=true;rgcSend();}
  else if(a==='pin')rgpSet(id,false);
  else if(a==='unpin')rgpSet(id,true);
  else if(a==='pin-go'){const t=rgcTab();rgcGoto(id,t==='region'?'region':t);}
});
LZ_API.chatduel=()=>({S,RGC,RGD,RGD_SVG,esc,myId,toast,alErrText,rgcCivic,rgcPaint,rgcRegOf,rgcCh,rgdCan,rgpMay});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.DUEL=()=>({RGP,RGD,rgdMod,rgdCan,rgpChat,rgpMay,rgpSync,rgpPaint,rgdHeard});}catch(e){}

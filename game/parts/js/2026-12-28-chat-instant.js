/*@eager: the alliance's chat is asked for as the game connects, and every chat box sends through this*/
/* ── The chat opens and sends at once (28 Dec 2026) ──
   The owner's wish: no loading in the chat. The region's and the shared chats had been made quick before
   (2026-12-13-chat-load-fast.js); the alliance's channel and the diplomatic ones had not, and the drawer itself was slow
   to draw. No new database: the same listeners, asked for sooner, and what this browser already knows, shown at once.
   1. Asked for first. The region's alliances are asked for beside the chats (connect), not once the game has connected,
      and the player's own alliance chat with them, from the alliances this browser kept (rgcAllyKept).
   2. Kept. An alliance's channel ('al:' + its id) and a diplomatic one ('fa:' + its id) are kept with the other chats'
      lines (RGC_KEPT, rgcKeep), on the device for this account in this region alone, and go from it when the player leaves
      the alliance or the relationship ends (rgcKeptOnly).
   3. Sent at once. Your own line stands in the channel with a small clock the moment you send it, as in the region's
      chat, in the drawer and on the Diplomacy page (rgcPendAdd, rgcPendDone, rgcPendBack, rgcPendSettle).
   4. Drawn once. rgcPaint puts the lines in before it measures anything; the closed drawer already holds the lines it
      will open on (rgcAhead).
   5. The newest first. The drawer opens on its newest 24 lines, all the screen has room for; the older ones above
      them are laid out just after, a part at a time (rgcCut). */

/* ── 1. the player's alliances as this browser last knew them ──
   Until the server has given the region's alliances (AL.ready), the chat takes its alliances from here: which channel to
   ask for, and what its tab is called. Nothing else in the game reads them: an alliance's bonuses, its wars and its page
   wait for the server. A nation founded again since is not a member (as politics() has it). */
function rgcAllyKept(){
  if(AL.ready||OBS||PV||!S.nation||!S.uid||S.mode!=='world')return [];
  const K=rgcKeptIn;if(!K||!Array.isArray(K.a)||K.w!==rgcKeptWho())return [];
  const me=myId(),L=[];
  for(const e of K.a){const D=Array.isArray(e)&&e[1],m=D&&D.mem&&D.mem[me];if(!m||typeof e[0]!=='string'||S.nation.founded&&S.nation.founded>m.t+60000)continue;
    L.push({id:e[0],srv:true,kept:true,npc:false,ty:D.ty,name:D.name,founder:D.ld,leader:D.ld,members:Object.keys(D.mem),waiting:[],pending:[],invited:[],refused:[],inv:[],joined:{},doc:D});}
  return L;
}
/* the one whose channel is read, chosen as alChatA chooses it */
function rgcAllyKeptOn(){const L=rgcAllyKept();return L.length?L.find(A=>A.ty===AL.cty)||L.find(A=>A.ty===AL.ty)||L[0]:null;}
/* the server has given them: they are kept for the next visit, and the channels of any other alliance go from this browser */
function rgcAllyKeep(){
  if(!AL.ready||OBS||PV||S.mode!=='world'||!S.nation)return;
  const L=alMineAll().filter(A=>A.srv).map(A=>[A.id,A.doc]);RGC_ALK=L;
  rgcKeptOnly('al:',L.map(e=>e[0]));if(!L.length)rgcKeptOnly('fa:',[]);
  rgcKeptSave();
}

/* the rules refused the channel this browser had kept: the player has left that alliance since */
function rgcAllyGone(aid){if(rgcKeptIn&&Array.isArray(rgcKeptIn.a))rgcKeptIn.a=rgcKeptIn.a.filter(e=>!(Array.isArray(e)&&e[0]===aid));rgcKeptOnly('al:',rgcAllyKept().map(A=>A.id));}
/* the relationships of every alliance of the player are in: the channels of those that ended go from this browser */
function faKeptPrune(){const L=faMine();if(!L.length||!L.every(A=>FA.byAl.has(A.id)))return;
  rgcKeptOnly('fa:',L.flatMap(A=>[...FA.byAl.get(A.id)]).filter(rid=>FA.rels.has(rid)&&faLive(FA.rels.get(rid))));}

/* ── 2. of the kept channels of one kind (pre), only these stay ── */
function rgcKeptOnly(pre,ids){
  const go=k=>typeof k==='string'&&k.startsWith(pre)&&!ids.includes(k.slice(pre.length));let any=false;
  for(const k of [...RGC_KEPT.keys()])if(go(k)){RGC_KEPT.delete(k);any=true;}
  if(rgcKeptIn&&Array.isArray(rgcKeptIn.m)){const m=rgcKeptIn.m.filter(e=>!(Array.isArray(e)&&go(e[0])));if(m.length!==rgcKeptIn.m.length){rgcKeptIn.m=m;any=true;}}
  if(any)rgcKeptSave();
}

/* ── 3. a line on its way ──
   C: AL.chat or FA.chat. The line is drawn at once (rgcPendHTML in the drawer, alPendHTML and faPendHTML on the page), and leaves when the
   listener brings it, by the id the server gave it or, before the server has answered, as a new line of ours with the
   same words. A line the server refused is taken away, and its words go back to the box they came from. */
function rgcPendAdd(C,x,G){
  const L=C.list,p={x,t:Date.now(),top:L.length?L[L.length-1].t:0,id:'',...(G?{gf:G}:{})};
  C.pend=(C.pend||[]).concat(p);try{CLK.pendAt=performance.now();}catch(e){}return p;
}
function rgcPendDone(C,p,r){p.id=r&&typeof r.id==='string'?r.id:'';if(!p.id||C.list.some(m=>m.id===p.id))rgcPendBack(C,p);}
function rgcPendBack(C,p){C.pend=(C.pend||[]).filter(q=>q!==p);}
function rgcPendSettle(C){
  if(!C.pend||!C.pend.length)return;const me=myId(),ids=new Set(C.list.map(m=>m.id));
  C.pend=C.pend.filter(p=>p.id?!ids.has(p.id):!C.list.some(m=>m.a===me&&!m.fsys&&m.x===p.x&&m.t>p.top));
}
const RGC_WAIT='<span class="rgc-wait" title="Sending…"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.7V8l2.2 1.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span class="u-sr">Sending…</span></span>';
const alPendHTML=C=>(C.pend||[]).map(p=>`<li class="al-msg me pend"><p class="al-msg-h"><b>You</b>${RGC_WAIT}</p>${p.x?`<p class="al-msg-x">${esc(p.x).replace(/\n/g,'<br>')}</p>`:''}${p.gf?gifHTML(p.gf):''}</li>`).join('');
const faPendHTML=C=>(C.pend||[]).map(p=>`<li class="fa-ln me pend"><div class="fa-lx">${p.x?`<p class="rgc-x">${esc(p.x)}</p>`:''}${p.gf?gifHTML(p.gf):''}</div>${RGC_WAIT}</li>`).join('');
/* the Diplomacy page's own box for the alliance: the line stands in the channel at once, and the box is free again */
async function alPageSend(A,x){
  if(OBS){toast(obsWord()+': nothing can be changed.');return;}
  if(S.mode!=='world'){toast('Alliances need the online game.');return;}
  if(AL.busy)return;
  const C=AL.chat,p=rgcPendAdd(C,x,null);AL.busy='alPost';AL.msg='';AL.draft='';alPaint();stickDown('al:'+A.id);
  try{const r=await alReq({op:'alPost',aid:A.id,x,mn:rgcMnIds(x,A)});achPend('rch');rgcPendDone(C,p,r);}
  catch(e){rgcPendBack(C,p);if(!AL.draft)AL.draft=x;AL.msg=alErrText(e);toast(AL.msg);}
  finally{AL.busy='';alPaint();}
}
/* the relationship page's */
async function faPageSend(rid,x){
  if(OBS){toast(obsWord()+': nothing can be changed.');return;}
  if(FA.busy)return;
  const C=FA.chat,p=C.rid===rid?rgcPendAdd(C,x,null):null;FA.busy='post';FA.msg='';FA.f.chat='';FA.stick=true;faPaintNow();
  try{const r=await faCall({op:'faPost',rid,x,mn:faMnIds(x),rk:rgwRank(),rkn:RK_MARK_VER});achPend('rch');if(p)rgcPendDone(C,p,r);const P=FA.priv.get(rid);if(P)faSeenSet(rid,P.mc+1);}
  catch(e){if(p)rgcPendBack(C,p);if(!FA.f.chat)FA.f.chat=x;FA.msg=faErr(e);toast(FA.msg);}
  finally{FA.busy='';faPaintNow();}
}
/* the page is drawn at once, the box with it: faRepaint waits a moment, and leaves a box being written in alone */
function faPaintNow(){if(S.view==='diplomacy'&&AL.tab==='foreign')render();else faRepaint();}

/* ── 4. drawn ahead ──
   A chat heard while the drawer is shut is drawn into it in an idle moment, when it is the one the drawer would open on,
   so that opening it has little left to do (rgcListPut leaves lines that are the same). At most every RGC_AHEAD, and not
   in a tab out of sight. */
const RGC_AHEAD=8000;let rgcAheadT=0,rgcAheadAt=-1e9;
function rgcAhead(k){
  if(RGC.open||rgcAheadT||document.hidden||!rgcOn())return;
  try{if(rgcAheadTab()!==k)return;}catch(e){return;}
  rgcAheadT=setTimeout(()=>rgcIdle(()=>{rgcAheadT=0;rgcAheadAt=performance.now();try{rgcAheadNow();}catch(e){}}),Math.max(300,rgcAheadAt+RGC_AHEAD-performance.now()));
}
/* the tab it would open on. rgcTab forgets a chosen tab that is not there: with the drawer shut the alliance's or a
   diplomatic one may only not be there yet, so the choice is left alone here */
function rgcAheadTab(){return rgcTabs().some(x=>x[0]===RGC.tab)?RGC.tab:'region';}
function rgcAheadNow(){
  if(RGC.open||!rgcOn()||!S.nation)return;
  const tab=rgcAheadTab(),chose=RGC.tab;if(tab==='haps'||/^fa-/.test(tab))return;RGC.tab=tab;
  try{rgcAheadDraw(tab);}finally{RGC.tab=chose;}
}
function rgcAheadDraw(tab){
  const d=rgcDock(),list=d.querySelector('#rgc-list'),C=tab==='ally'?null:rgcCh();if(!list||!d.hidden)return;
  /* with the New divider where opening the drawer will put it (rgcOpen, rgwLook) */
  const was=C&&[C.mark,C.markTop];if(C){C.mark=C.seen;C.markTop=C.top;}
  try{rgcListPut(list,rgcListHTML(tab),true);}finally{if(C)[C.mark,C.markTop]=was;}
}
/* ── 5. the newest lines first ──
   Laying out sixty lines, each with its flag, marks and buttons, is most of what opening the drawer costs on a phone.
   All of them are in the list from the start; those above the newest 24 are kept out of the first picture
   (css, .rgc-cut1 and .rgc-cut2) and come in two steps once it is on the screen, or at once when the reader scrolls. The place in
   the list is kept from its foot, where nothing changes. Not for a line to be shown, nor for the drawer over the whole
   screen, which has room for more. */
function rgcCut(){
  const l=RGC.dock&&RGC.dock.querySelector('#rgc-list');if(!l||!RGC.stick||RGC.goto||RGC.full||document.hidden||rgcTab()==='haps')return;
  l.classList.add('rgc-cut1');requestAnimationFrame(()=>rgcIdle(()=>{rgcUncut(false);rgcIdle(()=>rgcUncut(true));}));
}
function rgcUncut(all){
  const b=RGC.dock&&RGC.dock.querySelector('#rgc-body'),l=b&&b.querySelector('#rgc-list'),k=l&&l.classList;if(!k||!k.contains('rgc-cut1')&&!k.contains('rgc-cut2'))return;
  const up=RGC.stick?0:b.scrollHeight-b.scrollTop;
  k.remove('rgc-cut2');if(k.contains('rgc-cut1')){k.remove('rgc-cut1');if(!all)k.add('rgc-cut2');}
  if(RGC.stick)stickPin(b);else b.scrollTop=b.scrollHeight-up;
}
/* a finger or pointer comes to a channel this browser holds nothing of: its newest lines are read ahead, once, so
   choosing it shows them */
const RGC_FA_WARM=new Set();
function faWarm(rid){
  if(!FA_ID.test(rid)||RGC_FA_WARM.has(rid)||RGC_KEPT.has('fa:'+rid)||!S.db||OBS||sgSaverOn()||!FA.rels.has(rid))return;RGC_FA_WARM.add(rid);
  if(rgcKeptIn&&rgcKeptIn.w===rgcKeptWho()&&rgcKeptIn.m.some(e=>Array.isArray(e)&&e[0]==='fa:'+rid))return;
  S.db.collection('faRel/'+rid+'/chat').orderBy('t','desc').limit(RGC_FIRST).get().then(qs=>{
    if(!RGC_KEPT.has('fa:'+rid)&&qs.docs.length)RGC_KEPT.set('fa:'+rid,qs.docs.map(d=>faLineOf(d,FA.rels.get(rid))).sort((a,b)=>a.t-b.t));},()=>{RGC_FA_WARM.delete(rid);});
}
for(const ev of ['pointerover','pointerdown','focusin'])document.addEventListener(ev,e=>{
  const b=e.target&&e.target.closest&&e.target.closest('#rgc-dock [data-v^="fa-"]');if(b)try{faWarm(b.dataset.v.slice(3));}catch(x){}},{passive:true});

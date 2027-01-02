/* ───────── Citadel Ares: a division for a hex (#826; docs/ca-odds.md; ideas 59, 285, 400, 433 and 476) ─────────
   Tapping a hex on the World map lists the player's divisions that can go there, under what the panel says of the hex:
   - land of another nation: "Attack with a division", every one that can reach it, the soonest there first, with its
     odds as a range, the Best choice, its readiness, its way and what speaks for and against it on that hex. One opened
     shows the battle's four buckets for both sides, each number with its parts, and its order to set out;
   - the player's own land, or a hex a division of theirs holds: "Send a division here", with the time it takes.
   The way is worked out here, by the rules the server runs (camarchcore); the odds and the Best choice are the server's
   (civic op caOdds, functions/ca-odds.js), from what this nation may know and nothing else. The order is the march's own
   (op caMarch, functions/ca-march.js), which judges it again.
   It is a lazy page, casend, asked for once the nation has a division and looks at a hex. This part keeps the hook into the
   panel and the clicks. A computer nation's land has the list once its army is there (#810): the region's summaries hold one
   for it (CAB.sum).
   Dark: only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. */
/* q: the odds asked for, by what was asked; c: the hex looked at, div the division opened on it, part the number opened, mv:
   the list of a move is open, msg: what was refused */
const CSN={q:new Map(),c:-1,div:'',part:'',mv:false,busy:'',msg:'',asked:0};
/* the water hexes under this nation's sea tunnels, as the server counts them (functions/ca-march.js marchTunnels) */
function csnTunnels(now){const s=new Set();try{for(const V of jvList(myId()))if(V.k==='tunnel'&&jvLive(V,now)&&Array.isArray(V.path))for(const c of V.path)if(MAP.T[c]<2)s.add(c);}catch(e){}return s;}
LZ_API.casend=()=>({S,CSN,caPzOn,caPzSay,CDV,CMR,CAB,CPW_TITLES,MAP,MAP_T0,esc,list,toast,caCfg,lzMod,pol,regMs,fmtWait,rel,peaceWhen,territory,cityState,myId,warWith,sameAlliance,conqCap,wrAttackWhy,wrSafeUntil,casHere,cundHold,cundAsk,ccfHold:(id,now)=>ccfHold(id,now),ccfWaitSay:id=>ccfWaitSay(id),cmrDue,updateMapPanel,redrawMaps,tunnels:csnTunnels,alSame,warCan:csnMay,warToo:csnToo,lets:now=>cakLets(now),askMay:(id,now)=>cakMay(id,now),askSig:now=>cakSig(now),askRoom:(id,el,o)=>cakRoom(id,el,o)});
/* how this nation could go to war with nation x now, by what its own war box offers: 'form' the casus belli, 'ask' the plain
   declaration, or '' (#925); 'wait' while that box is being fetched, and the panel is drawn again once it is here */
function csnWar(x){let h='';try{h=warControls(x);}catch(e){}return /class="lz-wait"/.test(h)?'wait':/data-cas="open"/.test(h)?'form':/data-act="war-(ask|declare)"/.test(h)?'ask':'';}
/* whether it could go to war with that nation; null while the box is being fetched */
function csnMay(x){const k=csnWar(x);return k==='wait'?null:k!=='';}
/* "Go to war with … too?": the form opens over the hex the player is planning for; the plain one is asked in that nation's box */
function csnToo(id,el){
  const x=findNation(id),k=x?csnWar(x):'';if(k==='form'||k==='wait'){if(typeof CCB==='object')CCB.opener=el;casOpen(id);return;}
  if(k)S.confirmWar=id;openMapAt(id);
}
const csnHere=()=>caHere('ca1')&&cabActs()&&!!S.nation&&!!S.uid&&S.mode==='world'&&cellOf(S.nation.loc)>=0&&!!(CDV.army&&CDV.army.div&&Object.keys(CDV.army.div).length);
/* the page once it is here, with the rules it goes by; asked for together, and the panel is drawn again as each arrives */
const csnMod=()=>{const l=['casend','camarchcore','cadivcore','careadycore','cadivs'].map(k=>lzMod(k));return l.every(Boolean)?l[0]:null;};
/* the hex the player chose. A claim the page itself proposes (S.mapClaim) is not one */
const csnCell=()=>S.mapCell!=null?S.mapCell:S.mapTarget!=null?S.mapTarget:S.mapInspect;
MAP_PANEL.unshift(()=>{
  if(S.mpMode||!csnHere())return '';const c=csnCell();if(!Number.isInteger(c)||c<0||c>=MAP.N)return '';
  const T=territory(),o=T.owner[c],x=o>=0?T.list[o]:null;if(!x||x.hid||(x.npc&&!CAB.sum.has(x.id))||(S.mapSel!=null&&S.mapSel!==x.id))return '';
  const m=csnMod();return m?m.panel(T,c):'';
});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-csn]');if(!el||el.disabled||!csnHere())return;const m=csnMod();if(!m)return;e.preventDefault();m.on(el);});
/* for the tests (test/ca-send-e2e.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caSend={CSN,here:csnHere,mod:csnMod,cell:csnCell,pick:c=>{Object.assign(S,{mapSel:null,mapCell:null,mapTarget:null,mapClaim:null,mapSite:null,mapInspect:c});const T=territory(),o=T.owner[c];if(o>=0){if(o===T.byId[myId()])S.mapCell=c;else S.mapSel=T.list[o].id;}centerMain(c,NEAR_Z);updateMapPanel();redrawMaps();}};}catch(e){}

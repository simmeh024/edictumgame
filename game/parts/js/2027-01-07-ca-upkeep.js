/* ───────── Citadel Ares: upkeep, the reserve and base morale (#804; docs/ca-upkeep.md; ideas 6, 47, 456 and 475) ─────────
   An army uses food, oil and a little iron every day of its region's own time; units in no division are in reserve, at a share of
   it. The bill is worked out by the server's own rules (game/lazy/caupkeepcore.js, written from functions/ca-upkeep-core.js) from
   the layout the divisions page holds, and comes off what the stock gains each day (STOCK_ADDS): never below nothing, so upkeep
   does not empty a stock. It is this nation's own business: an army's size is nobody else's to know, so the bill stands in the half
   of the save that only its player reads (n.cup: OWN_KEYS, src/shim.js), {food, oil, iron} a day of the region's time and q, the
   share of the food that is there. So it is charged from the first page on, before the army is read, and the server reads there how
   well the army is fed (functions/ca-upkeep.js), which works out each base's morale once a day.
   The words and the drawing are the lazy page caupkeep: a base's morale on its own card, the section Upkeep on the Cities page.
   Dark: nothing is charged, drawn or saved where Citadel Ares 1 is off (caHere('ca1')): only in the Forbidden Reach while the switch
   is off. */
const CUP={off:0,key:'',t:0,at:0};
LZ_API.caupkeepcore=()=>({});
LZ_API.caupkeep=()=>({S,CDV,CAB,CUP,esc,caCfg,cabMine,lzMod,regMs,DAY,fmtAmt,fmtWait,fmtDate,fmtTime,pol,cupRate,cupClock,onLeave:()=>lveOn(Date.now())});
/* the bill the nation's save holds, where it is charged; null for anybody else's nation, which has none */
const cupHeld=n=>n&&!n.npc&&n.cup&&typeof n.cup==='object'&&caHere('ca1')?n.cup:null;
/* the bill that counts at a moment, CUP.at (now when that is 0): leave has one of its own (2027-01-11-ca-leave.js) */
let cupAt=n=>cupHeld(n);
/* how many days of the region's own time a real day has: 4 in the Forbidden Reach */
const cupClock=()=>DAY/regMs(DAY);
STOCK_ADDS.push(n=>{const c=CUP.off?null:cupAt(n);if(!c)return null;const k=cupClock(),o={};for(const r of ['food','oil','iron'])if(c[r]>0)o[r]=-c[r]*k;return o;});
/* what the stock would gain of each material a real day without the army */
function cupRate(n){CUP.off++;try{return stockRates(n);}finally{CUP.off--;}}
/* the stockpile's day, line by line: the army on a line of its own, taken out of "Other effects" */
rbdParts=(f=>function(n,r){
  const P=f.apply(this,arguments);try{const c=P&&cupAt(n);if(!c||!(c[r]>0))return P;const v=stockRates(n)[r]-cupRate(n)[r];if(!(v<=-0.05))return P;
    const o=P.stock.find(x=>x[0]==='Other effects');if(o){o[1]-=v;if(Math.abs(o[1])<0.05)P.stock.splice(P.stock.indexOf(o),1);}else P.stock.push(['Other effects',-v]);
    P.stock.push(['Your army: upkeep',v]);const z=P.stock.find(x=>x[0]==='Other effects');if(z&&Math.abs(z[1])<0.05)P.stock.splice(P.stock.indexOf(z),1);}catch(e){}return P;})(rbdParts);
/* the bill now, with q: undefined while a page or the army is not in yet, null for a nation with no units */
function cupNow(n){
  if(!CDV.army||!CDV.head||CAB.mine===null)return undefined;const U=lzMod('caupkeep');if(!U)return undefined;const b=U.bill(false);if(b===undefined)return undefined;
  if(!b||!b.units)return null;const K=lzMod('caupkeepcore'),r=num0(cupRate(n).food)/cupClock();return K.cupOf({...b,q:b.food>0?r/b.food:1});
}
NORM_HOOKS.push((n,d)=>{const c=d&&d.cup;delete n.cup;if(!c||typeof c!=='object')return;const o={};
  for(const r of ['food','oil','iron'])o[r]=Number.isFinite(c[r])&&c[r]>0?Math.min(Math.round(c[r]*100)/100,1e6):0;o.q=Number.isFinite(c.q)?clamp(Math.round(c.q*100)/100,0,1):1;n.cup=o;});
/* every save holds the bill as it is then: what the stock gained until now went by the bill it held before */
const cupMine=()=>!!(S.nation&&!S.nation.npc&&S.nation.name&&S.ownIn&&S.mode==='world'&&!OBS&&!PV&&!tabPassive&&!S.moving&&!S.dissolving&&caHere('ca1'));
COMMIT_HOOKS.push(n=>{if(!cupMine()||!n||n.npc)return [];let c;try{c=cupNow(n);}catch(e){c=undefined;}if(c)n.cup=c;else if(c===null)delete n.cup;return [];});
/* and an army that changed while nothing else did (units built, a base lost) is saved with its new bill, once it has been read */
function cupSync(){
  CUP.t=0;if(!cupMine()||regBlocked())return;let c;try{c=cupNow(S.nation);}catch(e){return;}
  if(c===undefined)return;const h=S.nation.cup||null,far=r=>Math.abs((c?c[r]:0)-(h?num0(h[r]):0))>0.02*Math.max(0.5,c?c[r]:0);
  if(!c===!h&&!['food','oil','iron'].some(far))return;commit(clone(S.nation));saveSoon();
}
shell=(f=>function(){
  try{if(cupMine()&&CDV.army&&CDV.head&&(CDV.army.div||CDV.army.rs||Object.keys(CDV.head.u||{}).length)){
    const k=[CDV.key,CDV.reads,CAB.ver,!!lzMod('caupkeep')&&lzMod('caupkeep').ready()].join('|');if(k!==CUP.key){CUP.key=k;clearTimeout(CUP.t);CUP.t=setTimeout(cupSync,1500);}}}catch(e){}
  return f.apply(this,arguments);})(shell);
/* a base's own card: its morale, under its soldiers */
cabCardHTML=(f=>function(b){const h=f.apply(this,arguments);if(!b||!b.mine||!caHere('ca1'))return h;let x='';
  try{const u=lzMod('caupkeep');x=u?u.baseLine(b.id):'';}catch(e){x='';}if(!x)return h;
  const i=h.indexOf('class="cab-nm"'),r=h.indexOf('class="hint cab-room"'),j=i<0?-1:h.indexOf('</p>',r>i?r:i);return j<0?h:h.slice(0,j+4)+x+h.slice(j+4);})(cabCardHTML);
/* the Cities page: what the army uses a day, under its soldiers */
citiesView=(f=>function(){const h=f.apply(this,arguments);if(!caHere('ca1')||!S.nation||cellOf(S.nation.loc)<0||!cabMine().length)return h;let x='';
  try{const c=lzMod('caupkeepcore'),u=lzMod('caupkeep');x=c&&u?u.section():`<section class="section" data-ca="ca1" aria-label="Upkeep">${lzWait(c?'caupkeep':'caupkeepcore','your army’s upkeep')}</section>`;}catch(e){x='';}return h+x;})(citiesView);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caUpkeep={CUP,held:()=>cupHeld(S.nation),now:()=>cupNow(S.nation),rate:()=>cupRate(S.nation),stock:()=>stockRates(S.nation),clock:cupClock,sync:cupSync,parts:r=>rbdParts(S.nation,r),accrue:(st,at,now)=>whAccrue(S.nation,st,at,now,stockRates(S.nation)),mods:()=>({core:lzMod('caupkeepcore'),ui:lzMod('caupkeep')})};}catch(e){}

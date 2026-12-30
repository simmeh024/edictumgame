/* ───────── Citadel Ares: divisions, slots and battalions (#800; docs/ca-divisions.md; ideas 53, 54, 58, 473 and 478) ─────────
   A division is a set of battalion slots at a military base; the battalions in no division wait in the base's reserve.
   The server makes every change (functions/ca-divisions.js, civic ops caDivNew, caDivMove and caDivDisband): it holds
   each count to the army ledger, keeps the limits and seals the change. The nation reads its army record
   (caForces/{uid}) and its ledger's head (caLedger/{uid}); units no battalion names yet (built, granted) wait at its
   first base.
   The Cities page shows them under the bases, from three lazy pages: cadivcore and
   careadycore, the rules (functions/ca-div-core.js and, #802, ca-ready-core.js, which the server runs) and cadivs, the
   drawing and the buttons. This part keeps what must work before they arrive: following the two documents, the section
   that asks for the pages, and the clicks.
   Dark: everything here is followed, drawn and sent only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach
   while the switch is off. The section carries data-ca="ca1". */
const CDV={army:null,head:null,key:'',off:[],reads:0,err:'',busy:false,msg:'',ui:{}};
LZ_API.cadivcore=()=>({});LZ_API.careadycore=()=>({});
LZ_API.cadivs=()=>({S,CDV,CAB,CAB_LV,esc,render,toast,caCfg,cabMine,cabActs,cabPaid,cabLack,cabCost,fmtWait,pol,maxReady,READY_BASE,RESERVE_READY,rsFxN,regMs,lzMod,CMR,CRP,MAP,placePhrase,nameOf,cmrDue});
function cdvStop(){for(const f of CDV.off)try{f();}catch(e){}CDV.off=[];CDV.key='';CDV.army=null;CDV.head=null;CDV.ui={};CDV.msg='';}
function cdvFollow(){
  const on=!!(S.db&&S.nation&&S.uid&&REG&&caHere('ca1')),key=on?S.uid+'|'+REG.id:'';
  if(key===CDV.key)return;
  cdvStop();if(!on)return;
  CDV.key=key;const uid=S.uid,drawn=()=>{if(S.view==='cities')render();},bad=()=>{CDV.err='Your divisions could not be read just now.';};
  CDV.off.push(S.db.doc('caForces/'+uid).as('ca.army').onSnapshot(s=>{CDV.reads++;if(CDV.key!==key)return;CDV.army=s.exists&&s.data()||{};CDV.err='';drawn();if(S.view==='map')mapNews();},bad));
  CDV.off.push(S.db.doc('caLedger/'+uid).as('ca.ledger').onSnapshot(s=>{CDV.reads++;if(CDV.key!==key)return;CDV.head=s.exists&&s.data()||{};drawn();},bad));
}
/* a tester-tools grant of units (functions/forbidden-tools.js units) is in the ledger already: the game marks it taken and says so */
Object.assign(FRG_APPLY,{units(n,x){const c=Object.values(x&&x.u||{}).reduce((t,v)=>t+(v|0),0);return c?c+' Citadel Ares units, in its army ledger':'';}});
shell=(f=>function(){try{cdvFollow();}catch(e){}return f.apply(this,arguments);})(shell);
citiesView=(f=>function(){const h=f.apply(this,arguments);if(!caHere('ca1')||!S.nation||cellOf(S.nation.loc)<0)return h;let x='';
  try{const c=lzMod('cadivcore'),u=lzMod('cadivs'),r=lzMod('careadycore');x=c&&u&&r?u.section():`<section class="section" data-ca="ca1" aria-label="Divisions">${lzWait(!c?'cadivcore':!u?'cadivs':'careadycore','your divisions')}</section>`;}catch(e){x='';}return h+x;})(citiesView);
for(const ev of ['click','input','change'])document.addEventListener(ev,e=>{const el=e.target.closest&&e.target.closest('[data-cdv]');if(!el||!S.nation||!caHere('ca1'))return;const u=lzMod('cadivs');if(u)u.on(e,el);});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caDivs={CDV,mods:()=>({core:lzMod('cadivcore'),ui:lzMod('cadivs')})};}catch(e){}

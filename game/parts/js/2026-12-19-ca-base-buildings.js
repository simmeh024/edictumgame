/* ───────── Citadel Ares: the base's own buildings (#799; docs/ca-base-buildings.md; ideas 43, 438, 477 and 494) ─────────
   Barracks blocks, Motor Pool, Armoury, Depot, Training Range, Field Hospital, Drill Ground and Staff HQ: one of each at a
   base, in its level's slots, levels I to V up to the base's own level. The server builds them (functions/ca-base-bld.js,
   civic op caBld, paid as a base's upgrade is: cabPaid), the region's resolver finishes each and seals its level in the
   army ledger. The bases read (CAB.mine) carry them: bb for what stands, bu for the build under way (cabDue asks the
   resolver once its hours are up; cabPays counts their payments).
   The Cities page shows them under the bases, from two lazy pages (docs/game-source.md › Lazy pages): cabldcore, the rules
   (written from functions/ca-bld-core.js, which the server runs, by node tools/ca-bld-lazy.mjs) and cablds, the drawing
   and the buttons. This part keeps the section that asks for them, and the clicks.
   Dark: drawn and sent only where Citadel Ares 1 is on (caHere('ca1')), for a nation with a base. data-ca="ca1". */
const CBB={msg:'',mc:''};
LZ_API.cabldcore=()=>({});
LZ_API.cablds=()=>({S,CAB,CBB,CAB_LV,esc,list,render,toast,fmtWait,caCfg,caHere,cabMine,cabActs,cabPaid,cabSettle,cabDue,cabCost,cabHrs,cabLack,lzMod});
citiesView=(f=>function(){const h=f.apply(this,arguments);if(!caHere('ca1')||!S.nation||!cabActs()||!cabMine().length)return h;let x='';
  try{const c=lzMod('cabldcore'),u=lzMod('cablds');x=c&&u?u.section():`<section class="section" data-ca="ca1" aria-label="Base buildings">${lzWait(c?'cablds':'cabldcore','your base buildings')}</section>`;}catch(e){x='';}return h+x;})(citiesView);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cbb]');if(!el||!S.nation||!caHere('ca1'))return;const u=lzMod('cablds');if(u)u.on(e,el);});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caBld={CBB,mods:()=>({core:lzMod('cabldcore'),ui:lzMod('cablds')})};}catch(e){}

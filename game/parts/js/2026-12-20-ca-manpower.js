/* ───────── Citadel Ares: soldiers, manpower and crews (#803; docs/ca-manpower.md; ideas 4, 46, 478 and 479) ─────────
   Every unit has a crew: for counting soldiers one unit stands for 150 to 800 people (crew.*). A nation's own base
   card says how many soldiers the base houses, as a city's card says its people ("Fort Ardent · 46,000 soldiers"), and
   how many its Barracks blocks have room for. The soldiers keep counting in their home cities: nothing moves, so the
   nation's population is the same with an army or without one. The manpower pool is the people of fighting age
   (manpower.ages, read from the age pyramid of the echo of war, ecShape, so a war's thin years make a hollow class) times
   a mobilisation rate (manpower.rate), the higher one with Conscription. It shows only as a warning (idea 478): when
   the army has passed it, and when an order would pass it (cmpOrderWarn, which the order form of #819 asks).
   Nothing here writes or sends anything: soldiers are counted from the army ledger and the army record the divisions
   part follows (CDV, game/parts/js/2026-12-19-ca-divisions.js), with the rules of the lazy page cacrewcore (written from
   functions/ca-crew-core.js, which the server's later parts count with too) and the drawing of the lazy page cacrews.
   Dark: drawn only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. The
   section carries data-ca="ca1", and the base card's line sits inside the base's own card, which carries it too. */
LZ_API.cacrewcore=()=>({});
LZ_API.cacrews=()=>({S,CDV,esc,caCfg,cabMine,lzMod,popNow,pol,almanac,myId,ecCohorts,ecShape,fmtPop});
/* what a nation's own base card gains, once the pages it needs are in: its soldiers beside its name, and its room under
   it (nothing until then) */
cabCardHTML=(f=>function(b){const h=f.apply(this,arguments);if(!b||!b.mine||!caHere('ca1'))return h;let x=null;
  try{const u=lzMod('cacrews');x=u?u.baseLine(b.id):null;}catch(e){x=null;}if(!x)return h;
  const i=h.indexOf('class="cab-nm"'),j=i<0?-1:h.indexOf('</p>',i);return j<0?h:h.slice(0,j)+x[0]+'</p>'+x[1]+h.slice(j+4);})(cabCardHTML);
/* the Cities page: the army's soldiers, the crews, and the manpower warning, under the divisions */
citiesView=(f=>function(){const h=f.apply(this,arguments);if(!caHere('ca1')||!S.nation||cellOf(S.nation.loc)<0||!cabMine().length)return h;let x='';
  try{const c=lzMod('cacrewcore'),u=lzMod('cacrews');x=c&&u?u.section():`<section class="section" data-ca="ca1" aria-label="Soldiers and manpower">${lzWait(c?'cacrews':'cacrewcore','your soldiers')}</section>`;}catch(e){x='';}return h+x;})(citiesView);
/* an order of units {model: count}: the warning it earns if it would take the army past the manpower pool, or '' (also
   while the pages it needs are not in yet). Never a refusal */
function cmpOrderWarn(units,onOrder){if(!caHere('ca1')||!S.nation)return '';try{const u=lzMod('cacrews');return u?u.orderWarn(units,onOrder):'';}catch(e){return '';}}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caCrews={cmpOrderWarn,mods:()=>({core:lzMod('cacrewcore'),ui:lzMod('cacrews')})};}catch(e){}

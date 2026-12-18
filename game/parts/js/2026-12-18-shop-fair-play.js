/* ───────── fair play in the Shop: looks, never strength (issue #868, Citadel Ares 1f) ─────────
   The rule (docs/shop.md › Fair play): the Shop and the Club never touch materials, gold, rare materials, timers, queue
   slots or units. test/shop-fair-play.test.mjs holds the catalogue to it.
   The Shop's looks for the armed forces are called paint schemes, never camouflage: in the Armed Forces camouflage is
   something an army has, and the Shop must not seem to sell it. Today's Shop sells no such look yet (the packs come
   with the polish of part 6); the name is set here so they arrive under it.
   Ships dark (ca1): the line shows only where Citadel Ares 1 is on (caHere), so in a real region the Shop stays as it was
   until the go-live switch. It leaves out queue slots on purpose: the Club's construction queue (eight works instead of
   five) awaits the owner's decision in the audit (docs/shop.md), and the line must be true on the day it shows. */
const SHOP_PAINT=Object.freeze({en:'paint schemes',fr:'schémas de peinture'});
/* the Shop's name for its looks for the armed forces, in the page's language */
function shopPaintWord(){try{return uiLang()==='fr'?SHOP_PAINT.fr:SHOP_PAINT.en;}catch(e){return SHOP_PAINT.en;}}
/* the line under the Shop's heading: '' wherever Citadel Ares 1 is off */
function shopFairLine(){
  let on=false;try{on=caHere('ca1');}catch(e){on=false;}
  if(!on)return '';
  let fr=false;try{fr=uiLang()==='fr';}catch(e){fr=false;}
  const w=shopPaintWord();
  return `<p class="shop-fair" data-ca="ca1">${fr
    ?`Rien dans la Boutique ni dans le Club ne donne d’unités, de matériaux, d’or ou de matériaux rares, ni n’abrège un délai. Ses apparences pour les forces armées s’appellent des ${w}\u00a0: elles changent l’allure d’une unité, jamais ce qu’elle peut faire.`
    :`Nothing in the Shop or the Club gives units, materials, gold or rare materials, or shortens a timer. Its looks for the armed forces are called ${w}: they change how a unit looks, never what it can do.`}</p>`;
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.shopFair={SHOP_PAINT,shopPaintWord,shopFairLine};}catch(e){}

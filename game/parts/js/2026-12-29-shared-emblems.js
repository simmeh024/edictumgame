/*@eager: the arms in a nation's record are checked as the game loads: a charge not known by then would be dropped from them*/
/* ───────── one set of emblems for the Arms Studio and the Airline Studio (29 December 2026; docs/shared-emblems.md) ─────────
   The owner asked to "use the shield icons" for the airline, to "add the other icons to the shield designer" and to "add
   categories to help players navigate better".

   Charges from the airline's emblems (al-*, game/lazy/airlogo.js) and the region symbols (rs-*, game/lazy/regsym.js), free
   for everyone. Only those whose subject no charge has yet: a free owl, seahorse or tulip would take the worth out of the one a
   nation earned or bought. Each is a charge like any other in UNLOCKS, except that a loop over UNLOCKS does not meet it (enumerable:false, as a Shop piece nobody holds):
   those loops deal the arms of provinces, cities and alliances that have not chosen any, by their place in the list, and
   a longer list would give a province that players know other arms overnight. The Studios ask for them by name (semCharges).
   Their drawings are fetched when one is first drawn; until then it is left out, and semFresh has everything drawn again. */
/* [its name, its kind (AS_KD), the blazon's words] */
const SEM={
  'al-swallow':['Swallow','bi','a swallow volant'],'al-crane':['Crane','bi','a crane volant'],'al-geese':['Wild geese','bi','three wild geese volant'],'al-gull':['Gull','bi','a gull volant'],'al-swift':['Swift','bi','a swift volant'],
  'al-hummingbird':['Hummingbird','bi','a hummingbird hovering'],'al-paperbird':['Paper bird','bi','a paper bird'],'al-wing':['Wing','bi','a wing'],'al-wings':['Pair of wings','bi','a pair of wings conjoined'],'al-feather':['Feather','bi','a feather'],
  'rs-penguin':['Penguin','bi','a penguin'],
  'al-lionhead':['Lion’s head','cr','a lion’s head affronty'],'rs-fox':['Fox','cr','a fox’s head caboshed'],'rs-ram':['Ram','cr','a ram’s head caboshed'],'rs-camel':['Camel','cr','a camel'],'rs-frog':['Frog','cr','a frog'],'rs-butterfly':['Butterfly','cr','a butterfly volant'],
  'rs-turtle':['Sea turtle','se','a sea turtle'],'rs-swordfish':['Swordfish','se','a swordfish'],'rs-whale':['Whale','se','a whale'],'rs-dolphin':['Dolphin','se','a dolphin embowed'],'rs-octopus':['Octopus','se','an octopus'],'rs-crab':['Crab','se','a crab'],
  'al-waves':['Waves','se','three waves'],'al-sail':['Sails','se','a boat under sail'],
  'al-leaf':['Leaf','pl','a leaf slipped'],'al-palmsun':['Palm and sun','pl','a palm tree before a sun'],'rs-sunflower':['Sunflower','pl','a sunflower'],'rs-lemon':['Lemon','pl','a lemon slipped'],
  'rs-pomegranate':['Pomegranate','pl','a pomegranate'],'rs-cherry':['Cherry','pl','a cherry slipped'],'rs-pumpkin':['Pumpkin','pl','a pumpkin'],'rs-mushroom':['Mushroom','pl','a mushroom'],'rs-chilli':['Chilli pepper','pl','a chilli pepper'],
  'al-sunrise':['Sunrise','sk','a sun rising'],'al-northstar':['North Star','sk','the North Star'],'al-bolt':['Thunderbolt','sk','a thunderbolt'],'al-orbit':['Orbit','sk','a planet in its orbit'],'rs-snowflake':['Snowflake','sk','a snowflake'],
  'al-jet':['Jet','tr','a jet in flight'],'al-dart':['Paper plane','tr','a paper plane'],'al-glider':['Glider','tr','a glider'],'al-propeller':['Propeller','tr','a propeller'],'al-trail':['Vapour trail','tr','a vapour trail'],'al-globe':['Globe','tr','a globe'],
  'rs-balloon':['Hot-air balloon','tr','a hot-air balloon'],
  'al-peaks':['Peaks','bu','two mountain peaks'],'rs-castle':['Castle','bu','a castle'],'rs-cogwheel':['Cogwheel','to','a cogwheel'],
  'rs-amphora':['Amphora','th','an amphora'],'rs-teapot':['Teapot','th','a teapot'],'rs-drum':['Drum','th','a drum'],'rs-kite':['Kite','th','a kite'],'rs-barrel':['Barrel','th','a barrel'],
  'al-chevrons':['Chevrons','sh','three chevronels'],'al-ribbon':['Ribbon','sh','a ribbon'],'al-knot':['Endless knot','sh','an endless knot'],'al-pinwheel':['Pinwheel','sh','a pinwheel'],'al-swoosh':['Swoosh','sh','a swoosh']};
for(const k in SEM){Object.defineProperty(UNLOCKS,'c-'+k,{value:{k:'charge',n:SEM[k][0],src:'free'},enumerable:false});CZ_CHB[k]=SEM[k][2];}

/* ── the kinds both Studios sort by (AS_KD, 2026-12-17-arms-studio-tools.js) ── */
/* the region symbols' and the airline emblems' own kinds, by the emblem's name, for those that are not among the charges above */
const SEM_KIND={};
for(const [kd,ks] of Object.entries({bi:'eagle owl rooster swan',cr:'stag bear hare bull elephant bee snail horse',pl:'lotus acorn olive pine palm wheat grapes thistle cactus tulip',sk:'sun star comet moon cloud',
  se:'anchor lighthouse ship helm compass shell seahorse',bu:'windmill',to:'key anvil hourglass',ho:'crown gem',th:'lantern bell book lyre candle'}))for(const k of ks.split(' '))SEM_KIND[k]=kd;
for(const k in SEM)SEM_KIND[k.slice(3)]=SEM[k][1];
/* a charge's kind, or an emblem's by its bare name; what is listed nowhere is among the Things */
const semKind=id=>{const k=String(id);return k.startsWith('c-')?(SEM[k.slice(2)]||[])[1]||AS_KIND[k]||'th':SEM_KIND[k]||'th';};
/* every charge the Studios offer, kind by kind, the nation's own before the locked; the shared ones once their drawing is here */
const SEM_ORD=Object.keys(AS_KD);
function semCharges(){
  const L=Object.keys(UNLOCKS).filter(k=>UNLOCKS[k].k==='charge').concat(Object.keys(SEM).filter(semArt).map(k=>'c-'+k)),at=new Map(L.map((k,i)=>[k,SEM_ORD.indexOf(semKind(k))*2000+(asHas(k)?0:1000)+i]));
  return L.sort((a,b)=>at.get(a)-at.get(b));
}

/* ── the drawings ── */
function alSyms(){const m=typeof LZ_API.regsym==='function'?lzMod('regsym'):null;return m&&m._?m._.THINGS:null;}
/* a charge for the logo: flat, by its name, and whether the nation holds it */
function semFlat(k,c,d){return czCharge(k,c,d,1);}
function semName(id){const u=czU(id);return u&&u.k==='charge'?u.n:'';}
function semHeld(n,id){return czHolds(n,id,n&&n.cz);}
LZ_API.airlogo=()=>({esc,hash,flagSVG,AIR_PAINT,syms:alSyms,charge:semFlat,chName:semName,holds:semHeld});
function semArt(k){
  const M=LZ.mods.airlogo,L=k.startsWith('al-')?M&&M.MARKS:M&&LZ.mods.regsym&&alSyms();return L&&L[k.slice(3)]||null;
}
/* fetches what is missing, once, and then has all that was drawn without it drawn again: the crests, provinces and flags
   kept as pictures, what the Arms Studio measured, and the page. The region symbols' own page joins the game a moment after
   the start */
let semAsk=null;
function semLoad(){
  if(semAsk)return semAsk;
  return semAsk=(async()=>{for(let i=0;i<60&&typeof LZ_API.regsym!=='function';i++)await new Promise(r=>setTimeout(r,250));await Promise.all([lzLoad('airlogo'),lzLoad('regsym')]);})()
    .then(()=>{semFresh();return true;},()=>{setTimeout(()=>{semAsk=null;},20000);return false;});
}
function semFresh(){
  for(const f of [()=>CC_IMG.clear(),()=>PRVP_IMG.clear(),()=>{AG.mask.clear();AG.memo.clear();}])try{f();}catch(e){}
  try{if(AS.on)asPaint();}catch(e){}try{render();redrawMaps();}catch(e){}
}
czCharge=(f=>function(k,c,d,flat){
  if(!czHas(SEM,k))return f.apply(this,arguments);
  const L=semArt(k);if(!L){semLoad();return '<g data-sem=""/>';}
  return LZ.mods.airlogo.charge(L,c,d,flat);
})(czCharge);
/* a flag kept as a picture for the maps (fvImg) waits for a charge that is on it, as it waits for an uploaded picture */
const semPending=svg=>String(svg).includes('data-sem');
/* plurals the rule for them does not know: “three wild geese or” */
czBlazon=(f=>function(){return f.apply(this,arguments).replace(/\bgeeses\b/g,'geese').replace(/\bleafs\b/g,'leaves').replace(/\bpalm and suns\b/g,'palms and suns');})(czBlazon);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.SEM=()=>({SEM,AS_KD,SEM_KIND,UNLOCKS,semKind,semCharges,semArt,semLoad,czCharge,czU,czBlazon,czCleanArms,czArmsSVG});}catch(e){}

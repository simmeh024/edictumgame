/* ───────── city names in the flavour of the region and the type of state (19 December 2026) ─────────
   The owner asked to make the city name generator "more random, but fitting with the type of government and region".
   Before, every nation drew from the same thirty English roots and sixteen endings (Ashford, Port Holt), one name per hex.
   Now game/lazy/citynames.js draws it (a lazy page: its name lists load the first time a player is offered a name for a
   new city, not at start-up) from:
   - the naming family of the nation's citizens (fkFam: its own language when it names one, otherwise its region's), so a
     city in the Frostmarch is Kongsvik or Grimstad, in the Jade Terraces Takashima, in the Gilded Coast Marina di Rosano;
     a mixed region (the Meridian Reach, the Forbidden Reach, Terra) gives each nation one family of its own;
   - the type of state (fdFam, and for a crown its pretitle and leader: king, queen, prince or duke), about one name in
     three: Kongsberg, Dronningsvik, Saint-Ros, Kloster Eichstadt, Akazawa, Little Ashford, Fort Copper;
   - the hex: a coast leans to ports and bays, hills and mountains to heights;
   - every city name and capital already in the region, none of which it suggests again.
   Suggest, beside the name, draws another (S.ctnK). The same nation, hex, count of cities and draw always give the same
   name, so the suggestion holds still while the page is drawn again. */
LZ_API.citynames=()=>({bad:RV_BAD});
/* every city name in the region and every nation's capital, in lowercase */
function ctnTaken(){
  const s=new Set();
  try{for(const c of cityState(territory()).all)if(c.nm)s.add(String(c.nm).toLowerCase());}catch(e){}
  try{for(const x of allNations())if(x&&x.n&&x.n.capital)s.add(String(x.n.capital).toLowerCase());}catch(e){}
  return s;
}
function ctnArgs(cell){
  const n=S.nation||{};let fam='mix',gov='rep',coast=false;
  try{fam=fkFam(n);}catch(e){}try{gov=fdFam(n);}catch(e){}try{coast=isCoastal(cell);}catch(e){}
  return {seed:String(n.seed||''),cell,k:S.ctnK|0,nc:Array.isArray(n.cities)?n.cities.length:0,fam,gov,pt:String(n.pretitle||''),lead:String(n.leader||''),
    coast,high:MAP.T[cell]>=3,taken:ctnTaken()};
}
/* the name on the form is the stand-in drawn before the file arrived, and the file is here now: draw it again */
function ctnStale(){return !!(S.cityName&&S.ctnOld&&S.cityName===S.ctnOld&&LZ.mods.citynames);}
const ctnSuggestBtn=()=>`<button type="button" class="btn ghost" data-act="ct-suggest" title="Suggest another name for the city">Suggest</button>`;
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="ct-suggest"]');if(!el||S.citySite==null)return;
  const form=el.closest('form'),id=form&&form.id;
  S.ctnK=(S.ctnK|0)+1;S.cityName=cityNameIdea(S.citySite);S.cityMsg='';
  if(el.closest('#map-panel')&&typeof updateMapPanel==='function')updateMapPanel();else render();
  if(id)document.querySelector(`#${id} [data-act="ct-suggest"]`)?.focus({preventScroll:true});
});
/* a property of the probe, as every part's is: calling EDICTUM_PROBE would hand the tests this object in place of the game's */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.CTN=()=>({cityNameIdea,ctnArgs,ctnStale,ctnTaken});}catch(e){}

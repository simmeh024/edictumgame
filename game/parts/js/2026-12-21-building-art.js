/*@eager: the Build tab's cards and a city's tiles draw these pictures as they render*/
/* ───────── faint pictures of the buildings (21 December 2026, the owner's pictures) ─────────
   A card on the Build tab and a building's tile in a city carry a faint picture of the building behind their words,
   barely there, to keep the classical look: 27% in the dark theme, 37% in the light (css/2026-12-21-building-art.css).
   Each picture is drawn twice, for the dark theme and the light, in its group's colour, and served from src/bld as
   /bld/<name>-dark.webp and /bld/<name>-light.webp (640 px WebP at quality 60, about 12 KB each:
   faint as they are, more would not show). A retooled building shows its line's picture, <k>-t2-<line>
   or <k>-t3-<line>, where there is one (a tier III line without one falls back on the tier II line it grew from, b.l2),
   and otherwise its own; a building that rises through tiers of its own, the Warehouse (Tier I to V) and the
   Delegate's Residence (level I to III), shows <k>-tier<N> for its tier, or the nearest lower one there is a picture of. BLD_ART lists the pictures there are; test/building-art.test.mjs holds it to src/bld.
   The pictures load only as a card nears the screen (the browser's own lazy loading, which a page patched in place
   keeps: a script setting src later would be undone by renderPatch), and only the theme's own (the other is
   display:none, so it never comes into view); none with Save-Data on, and the styles hide them at high and maximum contrast. */
const BLD_ART=new Set(('airport aqueduct arcology armoury assay assay-t2-goldx assay-t2-vault barracks baths brewery bridgewk cannery '+
  'caravan cathedral cbank collfarm colossus conserv counting counting-t2-clearing counting-t2-guild court crewc '+
  'culture customs customs-t2-bonded customs-t2-tariff datacen digs diplo dockyard drillyard dsts elevator exchange '+
  'factory factory-t2-asm factory-t2-clean factory-t2-steel farm farm-t2-fertiliser farm-t2-grain farm-t2-orchard '+
  'farm-t2-ranch farm-t2-stores fortress freeport fusion gardens goldmine granary harbour harbour-t2-fleet '+
  'harbour-t2-merchant harbour-t2-salvage harbour-t3-abyssal harbour-t3-admiralty highways hospital '+
  'hospital-t2-institute hospital-t2-military hospital-t2-spa hospital-t2-teaching housing housing-t2-company '+
  'housing-t2-coop housing-t2-garden housing-t2-tower housing-t2-welcome hydro hyperloop library lockwk lunar '+
  'maproom maproom-t2-carto maproom-t2-survey maproom-t3-orders maproom-t3-terra market market-t2-covered '+
  'market-t2-trading mctrl milhosp mine mint monastery observ oilwell oracle orbital orepit outfit palace parade '+
  'parliament philo power press rail recycle reserve residence residence-tier2 residence-tier3 robo savings '+
  'savings-t2-postal savings-t2-society sawmill sawmill-t2-charcoal sawmill-t2-lumber sawmill-t2-paper scipark '+
  'secpol shorebat signals spaceport stadium staffhq teachhosp techcol temple theatre theatre-t2-cinema '+
  'theatre-t2-festival theatre-t2-opera theatre-t2-people treasury treasury-t2-audit treasury-t2-bank tsbeacon '+
  'tsbeacon-t2-fishery tsbeacon-t2-harbour tsgrain tsgrain-t2-harvest tsgrain-t2-market tslodge tslodge-t2-managed '+
  'tslodge-t2-sanctuary tsmason tsmason-t2-masons tsmason-t2-workshops tsoasis tsoasis-t2-garden tsoasis-t2-solar '+
  'tsobserv tsobserv-t2-institute tsobserv-t2-redoubt tunnelwk university vfarm wall warehouse warehouse-tier2 '+
  'warehouse-tier3 warehouse-tier4 warehouse-tier5 windfarm xclub').split(' '));
/* the picture for building k at tier tq ({t, ln}; l2: the tier II line of a tier III building; lv: the tier, 1 to 5,
   of a building with tiers of its own, bldArtLv), or '' */
function bldArtKey(k,tq,l2,lv){
  for(let i=Math.floor(+lv)||0;i>=2;i--)if(BLD_ART.has(k+'-tier'+i))return k+'-tier'+i;
  if(tq&&tq.t>=2){
    if(tq.ln&&BLD_ART.has(k+'-t'+tq.t+'-'+tq.ln))return k+'-t'+tq.t+'-'+tq.ln;
    if(tq.t>=3&&l2&&BLD_ART.has(k+'-t2-'+l2))return k+'-t2-'+l2;
  }
  return BLD_ART.has(k)?k:'';
}
/* the tier of a building with tiers of its own, from its city record (a Warehouse's level 0 to 4 is Tier I to V) or, for
   the Delegate's Residence, from the terms its nation held in the chair (dlResLevel, 1 to 3; a city tile is always one of
   the player's own cities), else 0 */
function bldArtLv(k,rec,now){try{
  if(k==='warehouse')return rec&&typeof whLevel==='function'?whLevel(rec,now)+1:0;
  if(k==='residence')return S.nation&&typeof dlResLevel==='function'?dlResLevel(S.nation)||0:0;
  return 0;
}catch(e){return 0;}}
function bldArtOff(){try{const c=navigator.connection;return !!(c&&c.saveData);}catch(e){return false;}}
/* the picture's markup, put last inside the card or tile (which then takes the class has-art) */
function bldArt(k,tq,l2,lv){
  const a=bldArtKey(k,tq,l2,lv);if(!a||bldArtOff())return '';
  const img=t=>`<img class="bart-${t[0]}" src="/bld/${a}-${t}.webp" alt="" loading="lazy" decoding="async" width="640" height="427">`;
  return `<span class="bart" aria-hidden="true">${img('dark')}${img('light')}</span>`;
}

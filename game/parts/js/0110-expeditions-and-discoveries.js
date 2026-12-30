/* ───────── expeditions and discoveries ───────── */
/* About 48 sites are seeded on the map from its own hash, so every player sees the same ones.
   An expedition's d20 is rolled when it leaves and revealed when it returns. The first nation
   whose expedition succeeds (earliest return time across everyone's records) names the site. */
const SITE_KINDS={
  falls:{n:'Waterfall',d:'a waterfall taller than a cathedral',dn:'{X} Falls',b:['hills','mountain','forest'],e:{tour:4,culture:1}},
  peak:{n:'Unclimbed peak',d:'an unclimbed mountain peak',dn:'Mount {X}',b:['mountain'],e:{tour:2,culture:2,happy:1}},
  ruins:{n:'Lost city',d:'the ruins of a city nobody remembers',dn:'the Ruins of {X}',b:['forest','arid','hills'],e:{culture:3,sci:2,tour:1}},
  idol:{n:'Sunken idol',d:'a great stone idol sunk in a bog',dn:'the Idol of {X}',b:['marsh'],e:{culture:2,weird:3,relig:1}},
  grove:{n:'Ancient grove',d:'a grove of trees older than any kingdom',dn:'the {X} Grove',b:['forest'],e:{env:3,culture:1,tour:1}},
  meteor:{n:'Meteorite crater',d:'a meteorite crater, with the meteorite still in it',dn:'the {X} Crater',b:['arid','farmland'],e:{sci:4}},
  springs:{n:'Hot springs',d:'hot springs bubbling out of the rock',dn:'{X} Springs',b:['mountain','hills','marsh'],e:{health:2,tour:2}},
  wreck:{n:'Treasure wreck',d:'a treasure ship wrecked on a remote islet',dn:'the Wreck of the {X}',b:['islet'],e:{wealth:2},stock:{goods:30}},
  colony:{n:'Lost colony',d:'a lost colony of your national animal on a remote islet',dn:'the {X} Rookery',b:['islet'],e:{env:2,happy:2}},
  cave:{n:'Painted cave',d:'a cave with painted walls',dn:'the {X} Caves',b:['hills','mountain'],e:{culture:3,sci:1}},
  valley:{n:'Hidden valley',d:'a hidden fertile valley',dn:'the {X} Valley',b:['mountain','hills'],e:{happy:1},stock:{food:30},land:1},
  seep:{n:'Oil seep',d:'oil seeping out of the ground',dn:'the {X} Seep',b:['arid','marsh'],e:{env:-1,wealth:1},stock:{oil:40}},
  stones:{n:'Standing stones',d:'a ring of standing stones',dn:'the {X} Stones',b:['farmland','hills'],e:{culture:2,weird:2,tour:1}},
  monastery:{n:'Cliff monastery',d:'a monastery cut into a cliff, still inhabited',dn:'the Monastery of {X}',b:['mountain'],e:{relig:2,culture:2}}
};
const SITE_MAX=96,EXP_RANGE=45,SITE_DC={farmland:9,hills:10,forest:11,marsh:12,arid:12,mountain:14,islet:13,polder:9};
function siteWord(h){const A=['Kar','Ost','Vel','Tam','Bri','Sel','Dun','Mor','Ash','Hal','Lin','Quen','Ror','Gal','Pel','Thal','Ev','Ira','Mab','Wen','Cor','Ys','Fen','Ul'],B=['row','ery','eth','mere','ardy','ion','avel','orn','issa','oth','enby','uin','ast','ock','ayne','ith','ora','esk'];return A[h%A.length]+B[(h>>>5)%B.length];}
const isIslet=c=>{const k=MAP.comp[c];return k>=0&&MAP.comps[k].size<=20;};
/* A site is known by its place in SITES: a find (n.disc s), an expedition (n.exp s), one planned (n.xb s), the stamp
   of the first find (stamps/<reg>/s<i>) and an edict about one (si) all hold that index. The sites are laid out by a
   hash of each land hex's key, so when the frontier added land (19 Nov 2026) its hexes joined the draw, took places in
   the list and pushed the rest along: past finds pointed at other sites, sites found long ago stood undiscovered and
   paid their first finder's rewards again. Now the charted map lays out its sites exactly as it did, measured on its
   own grid (hexDistIn: the globe wrapped at its width), lost places and all; after them come the sites the frontier's
   own build drew that the charted map has not, in that build's order, so that every index the frontier's build gave
   out still names its site (SITE_FZ, used once per record by remapLate). SITE_CAND holds each draw for the lost places. */
let SITE_CAND=null;
var SITE_FZ=null;
/* the ordinary sites of one draw: cand sorted as below; at(i) the hex's number on the grid it is measured on, C its width */
function siteSeed(cand,at,C){
  const out=[],cnt={},K=Object.keys(SITE_KINDS),npc=Object.values(MAP.npcLoc).map(at).filter(c=>c>=0);
  for(const [ph,h,i] of cand){
    const cap=ph?8:4;if(out.length>=(ph?SITE_MAX:48)){if(ph)break;continue;}
    const isl=isIslet(i),bk=BIOME_KEY[BIOME[i]],j=at(i);
    const fits=K.filter(x=>(cnt[x]||0)<cap&&(isl?SITE_KINDS[x].b.includes('islet'):SITE_KINDS[x].b.includes(bk)));
    if(!fits.length||npc.some(c=>hexDistIn(c,j,C)<6)||out.some(s=>hexDistIn(at(s.c),j,C)<7))continue;
    const k=fits[h%fits.length];cnt[k]=(cnt[k]||0)+1;out.push({c:i,k,x:siteWord(h>>>3)});
  }
  return out;
}
/* the Southern Reaches (4 Dec 2026): the new land's hexes, drawn apart from the old map's (below), so that every draw of
   the old map is the one it always was and no index in SITES moves */
let SITE_SOUTH=null;
const SITES=(()=>{
  const all=[];
  for(let i=0;i<MAP.N;i++)if(MAP.T[i]>=2){const k=cellKey(i);all.push([typeof k==='number'?0:1,hash('site:'+k),i]);}
  all.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
  const cand=SOUTH?all.filter(e=>e[2]<FRONT_N):all;if(SOUTH)SITE_SOUTH=all.filter(e=>e[2]>=FRONT_N);
  const self=i=>i;
  if(!MAP.chart||MAP.COLS===CHART_COLS){const L=siteSeed(cand,self,MAP.COLS);SITE_CAND=[{L,cand,at:self}];return L;}
  const at=i=>MAP.chart[i],old=cand.filter(e=>MAP.chart[e[2]]>=0),L=siteSeed(old,at,CHART_COLS);
  SITE_CAND=[{L,cand:old,at},{L:siteSeed(cand,self,MAP.COLS),cand,at:self}];
  return L;
})();
const SITE_AT=new Map();
/* ── lost places: five more kinds of site, harder to find, that only a nation whose old maps show their kind can see
   (Old maps at the outfitters, below) until somebody finds one; then it is on every map, like any discovery. About
   four of each kind are seeded on the map from its own hash, after the ordinary sites, and appended to SITES, so a
   discovery's index (n.disc s) works as before. lv: the Old maps block that shows the kind. ── */
const LOST_KINDS={
  cove:{n:'Pirate cove',d:'a pirates’ cove, with a beach of broken barrels and one very old parrot',dn:'the Cove of {X}',b:['islet'],e:{wealth:3},stock:{goods:50},lost:1,lv:1,dc:15},
  petrified:{n:'Petrified forest',d:'a forest turned to stone, every tree still standing',dn:'the Petrified Forest of {X}',b:['arid','forest'],e:{sci:3,tour:2,env:1},lost:1,lv:2,dc:15},
  icecave:{n:'Ice cave',d:'a cave of blue ice deep inside a glacier',dn:'the {X} Ice Caves',b:['mountain'],e:{tour:3,sci:2,weird:1},lost:1,lv:3,dc:17},
  temple:{n:'Sunken temple',d:'a temple half sunk in a bog, its bell still ringing at high water',dn:'the Sunken Temple of {X}',b:['marsh'],e:{culture:4,relig:2,tour:1},lost:1,lv:4,dc:16},
  observatory:{n:'Lost observatory',d:'an observatory nobody remembers building, pointed at a star nobody has named',dn:'the {X} Observatory',b:['hills','mountain'],e:{sci:5,edu:2},lost:1,lv:5,dc:18}
};
const LOST_ORDER=Object.keys(LOST_KINDS),LOST_PER=4;
/* a kind of place in the plural, lower case: "pirate coves", "lost observatories", "hermits’ libraries" */
function sitePl(nm){return String(nm).toLowerCase().replace(/’s /,'s’ ').replace(/([^aeiou])y$/,'$1ie')+'s';}
/* five more, only for Old maps refitted as the Lost Atlas (tier II, "the outfitters, tier II" below): lv 6 to 10 are its
   five tier II blocks (xuMapsLv). Seeded after every other site (below), so no site's index moves */
const LOST2_KINDS={
  whale:{n:'Whale graveyard',d:'a beach where the great whales come at the end, white with ribs as tall as houses',dn:'the {X} Bones',b:['islet'],e:{sci:3,tour:2,weird:1},stock:{oil:30},lost:1,lv:6,dc:16},
  glass:{n:'Glass desert',d:'a desert of green glass, melted long ago by something nobody wants to name',dn:'the Glass Sands of {X}',b:['arid'],e:{sci:2,tour:3,weird:2},stock:{goods:40},lost:1,lv:7,dc:16},
  crater:{n:'Crater lake',d:'a lake of impossible blue in the mouth of an old volcano',dn:'Lake {X}',b:['mountain','hills'],e:{tour:4,env:2,happy:1},lost:1,lv:8,dc:17},
  stair:{n:'Giants’ stair',d:'a stair of stone columns, each step taller than a man, that leads nowhere at all',dn:'the {X} Stair',b:['hills','farmland','polder'],e:{tour:3,culture:2,weird:2},lost:1,lv:9,dc:17},
  hermit:{n:'Hermit’s library',d:'a library in a hollow hill, kept for three hundred years by one hermit at a time',dn:'the Library of {X}',b:['forest','marsh'],e:{edu:3,culture:3,sci:2},lost:1,lv:10,dc:18}
};
const LOST2_ORDER=Object.keys(LOST2_KINDS);
/* ── the lost tribes (the Southern Reaches, 4 Dec 2026): peoples of the new land no map has drawn. Each is a site like
   any other, open to every expedition (no old maps needed), seeded on the new land only, after every other site. The
   first expedition to reach one makes first contact (the referee's freeCities doc, k 'tribe': "the lost tribes" near the
   free cities); from then on any nation whose land comes near enough may court it with envoys, trade with it, bring its
   elders gifts, ask them to join, or attack the village and take it by force. Until it joins a nation its village and the
   six hexes around it are nobody's to claim or grow onto (tribeBlk).
   pp: its people in millions (a range, drawn per tribe); def: how hard it fights, times its people.
   Everything between the tribes-core marks depends on the map alone: the build runs it for every region
   (tools/build-civic.mjs), so the referee knows each region's tribes and accepts no other. ── */
/* tribes-core */
const TRIBE_KINDS={
  reed:{n:'Reed folk',d:'a people who live on islands of woven reed and move their villages with the floods',dn:'the {X}',b:['marsh','polder'],e:{culture:3,env:1},stock:{food:40},tribe:1,dc:15,pp:[0.3,0.8],def:0.9},
  horse:{n:'Horse clans',d:'clans who live in felt tents and count their wealth in horses',dn:'the {X}',b:['farmland','arid'],e:{culture:2,happy:1,tour:1},stock:{food:30},tribe:1,dc:15,pp:[0.4,1.1],def:1.2},
  cliff:{n:'Cliff dwellers',d:'a people who live in houses cut into a cliff, reached by ladders they pull up at night',dn:'the {X}',b:['mountain','hills'],e:{culture:2,safety:1,sci:1},stock:{goods:30},tribe:1,dc:17,pp:[0.2,0.6],def:1.6},
  forest:{n:'Forest people',d:'a people of the deep forest who have never felled a tree they did not need',dn:'the {X}',b:['forest'],e:{env:3,culture:2},stock:{timber:40},tribe:1,dc:16,pp:[0.3,0.9],def:1.1},
  salt:{n:'Salt nomads',d:'caravan people who carry salt across the dry country and know every well by name',dn:'the {X}',b:['arid'],e:{wealth:2,culture:1},stock:{goods:40},tribe:1,dc:16,pp:[0.2,0.7],def:1},
  fisher:{n:'Island fishers',d:'fishers who have sailed the same reefs for a thousand years without once meeting a stranger',dn:'the {X}',b:['islet'],e:{culture:2,tour:1},stock:{food:40},tribe:1,dc:16,pp:[0.1,0.4],def:0.8}
};
const TRIBE_ORDER=Object.keys(TRIBE_KINDS),TRIBE_N=6,TRIBE_PER=2,TRIBE_GAP=16,TRIBE_RING=6;
/* a tribe's own name, from its hash: "the Karuai", "the Obunar" */
function tribeWord(h){const A=['Ka','O','U','Ta','Ma','Na','Wa','Ya','Ri','Lu','Mo','Te','Si','Ha','Ku','E','Ama','Ilo'],B=['ru','na','ka','wa','ri','lo','mi','ta','se','vu','no','ki','ba','do'],C=['i','a','u','ai','ar','en','ul','ok','an','e','um'];
  return A[h%A.length]+B[(h>>>5)%B.length]+C[(h>>>10)%C.length];}
/* a tribe's people in millions, the same for every player and for the referee */
function tribePpOf(reg,c,k,h){const K=TRIBE_KINDS[k];if(!K)return 0;const u=(h('tribe-pp:'+reg+':'+c)%1000)/1000;return Math.round((K.pp[0]+(K.pp[1]-K.pp[0])*u)*100)/100;}
/* where the tribes live: TRIBE_N villages on the land of rows below the old map (hexes n0 and on), at most TRIBE_PER of a
   kind, TRIBE_GAP hexes apart, each on a landmass of 40 hexes or more or on an islet (20 or fewer), in a kind its biome
   suits; in the order of a mix of each hex's site hash. M a map, B its biomes, BK the biomes' keys, h the game's hash */
function tribeDraw(M,B,BK,reg,h,n0){
  const P=2097152,out=[],cnt={},far=new Uint8Array(M.N),vis=new Int32Array(M.N),ks=[];let gen=0;
  const ring=(c,r)=>{gen++;vis[c]=gen;far[c]=1;let fr=[c];for(let d=0;d<r;d++){const nx=[];for(const x of fr)for(let k=0;k<6;k++){const j=M.nbr[x*6+k];if(j>=0&&vis[j]!==gen){vis[j]=gen;far[j]=1;nx.push(j);}}fr=nx;}};
  for(let i=n0;i<M.N;i++)if(M.T[i]>=2){const m=Math.imul(h('site:'+reg+':'+i)^0x3c6ef372,0xa54ff53a)>>>0;if(m<0x40000000)ks.push(m*P+i);}
  const keys=Float64Array.from(ks).sort();
  for(let q=0;q<keys.length&&out.length<TRIBE_N;q++){
    const m=Math.floor(keys[q]/P),i=keys[q]-m*P;if(far[i])continue;
    const k0=M.comp[i],sz=k0>=0?M.comps[k0].size:0,isl=sz>0&&sz<=20;if(!isl&&sz<40)continue;
    const bk=BK[B[i]],fits=TRIBE_ORDER.filter(x=>(cnt[x]||0)<TRIBE_PER&&(isl?TRIBE_KINDS[x].b.includes('islet'):TRIBE_KINDS[x].b.includes(bk)));if(!fits.length)continue;
    const k=fits[m%fits.length];cnt[k]=(cnt[k]||0)+1;out.push({c:i,k,x:tribeWord(m>>>3),tribe:1});ring(i,TRIBE_GAP);
  }
  return out;
}
/* tribes-core end */
const SOUTH_SITES=40,SOUTH_LOST=2;
/* Terra Incognita (the Map Room's tier III, 2026-12-14): six kinds of far place, two of each, harder than any lost place,
   that only an Atlas Office with the line shows (mrTiSeen) until somebody finds one. tl: the block that shows the kind
   (0, the retool itself). The line's own rules are in 2026-12-14-map-room-tiers.js */
const TI_KINDS={
  sky:{n:'Sky citadel',d:'a citadel built on a peak above the clouds, its gate still locked from the inside',dn:'the Citadel of {X}',b:['mountain'],e:{culture:4,tour:3,sci:1},lost:1,ti:1,tl:0,dc:19},
  causeway:{n:'Sunken causeway',d:'a stone road that runs straight into the sea and, by the look of the maps, out again somewhere else',dn:'the {X} Causeway',b:['islet','marsh','polder'],e:{culture:3,sci:2,tour:2},stock:{goods:40},lost:1,ti:1,tl:1,dc:19},
  camp:{n:'Lost expedition’s camp',d:'the camp of an expedition that never came home, its journals still dry in their tent',dn:'Camp {X}',b:['arid','forest'],e:{sci:4,edu:2},stock:{food:40},lost:1,ti:1,tl:2,dc:20},
  gold:{n:'City of gold',d:'a city with gilded roofs, abandoned in a hurry and in no particular order',dn:'the Golden City of {X}',b:['forest','marsh'],e:{wealth:4,tour:2},stock:{goods:60},lost:1,ti:1,tl:3,dc:20},
  edge:{n:'Edge of the map',d:'a cliff where the old cartographers wrote “here be dragons”, and somebody carved “no, there aren’t” underneath',dn:'{X}’s End',b:['hills','mountain','arid'],e:{weird:4,culture:2,tour:2},lost:1,ti:1,tl:4,dc:21},
  maze:{n:'Stone labyrinth',d:'a labyrinth of standing walls, every path ending at the same small door',dn:'the {X} Labyrinth',b:['farmland','hills','forest'],e:{culture:3,weird:2,sci:2},lost:1,ti:1,tl:5,dc:21}
};
const TI_ORDER=Object.keys(TI_KINDS),TI_PER=2;
function tribePp(si){const st=SITES[si];return st&&st.tribe?tribePpOf(REG.id,st.c,st.k,hash):0;}
{
  /* in the order of a second hash mixed from the ordinary sites' own (no string is hashed twice), packed with the cell
     into one number so a typed sort does the work, and only the lowest quarter of it (thousands of cells for twenty
     places); cells within 6 of a site or 5 of a computer capital are marked once. All of it a few milliseconds at start */
  /* each draw's (SITE_CAND): the charted map's own, and the frontier build's; a computer capital of the frontier was not
     there for the charted map's (at < 0) */
  for(const {L,cand,at} of SITE_CAND||[]){
  const K=LOST_ORDER,cnt={},P=2097152,blk=new Uint8Array(MAP.N),plain=L.length,vis=new Int32Array(MAP.N);let gen=0;
  const mark=(c,r)=>{gen++;blk[c]=1;vis[c]=gen;let fr=[c];for(let d=0;d<r;d++){const nx=[];for(const x of fr)for(let k=0;k<6;k++){const j=MAP.nbr[x*6+k];if(j>=0&&vis[j]!==gen){vis[j]=gen;blk[j]=1;nx.push(j);}}fr=nx;}};
  for(const st of L)mark(st.c,6);for(const c of Object.values(MAP.npcLoc))if(at(c)>=0)mark(c,5);
  const ks=[];for(let q=0;q<cand.length;q++){const e=cand[q],m=Math.imul(e[1]^0x9e3779b9,0x85ebca6b)>>>0;if(m<0x40000000)ks.push(m*P+e[2]);}
  const keys=Float64Array.from(ks).sort();
  for(let q=0;q<keys.length&&L.length-plain<K.length*LOST_PER;q++){
    const m=Math.floor(keys[q]/P),i=keys[q]-m*P;if(blk[i])continue;
    const isl=isIslet(i),bk=BIOME_KEY[BIOME[i]];
    const fits=K.filter(x=>(cnt[x]||0)<LOST_PER&&(isl?LOST_KINDS[x].b.includes('islet'):LOST_KINDS[x].b.includes(bk)));if(!fits.length)continue;
    const k=fits[m%fits.length];cnt[k]=(cnt[k]||0)+1;L.push({c:i,k,x:siteWord(m>>>3),lost:1});mark(i,6);
  }
  }
  /* the frontier build's sites the charted map has not, after its own, and where each of that build's indices is now */
  const B=SITE_CAND&&SITE_CAND[1]&&SITE_CAND[1].L;
  SITES.forEach((s,i)=>SITE_AT.set(s.c,i));
  if(B){for(const s of B)if(!SITE_AT.has(s.c)){SITE_AT.set(s.c,SITES.length);SITES.push(s);}SITE_FZ=B.map(s=>SITE_AT.get(s.c));}
  /* the Lost Atlas's places (2026-11-23), after every site above so no index moves: from this grid's own draw (the last
     of SITE_CAND), in the order of a third mix of its hashes, away from every site and computer capital */
  {const D=SITE_CAND&&SITE_CAND.length?SITE_CAND[SITE_CAND.length-1]:null;
  if(D){const K=LOST2_ORDER,cnt={},P=2097152,blk=new Uint8Array(MAP.N),vis=new Int32Array(MAP.N);let gen=0,put=0;
    const mark=(c,r)=>{gen++;blk[c]=1;vis[c]=gen;let fr=[c];for(let d=0;d<r;d++){const nx=[];for(const x of fr)for(let k=0;k<6;k++){const j=MAP.nbr[x*6+k];if(j>=0&&vis[j]!==gen){vis[j]=gen;blk[j]=1;nx.push(j);}}fr=nx;}};
    for(const st of SITES)mark(st.c,6);for(const c of Object.values(MAP.npcLoc))if(c>=0&&c<MAP.N)mark(c,5);
    const ks=[];for(const e of D.cand){const m=Math.imul(e[1]^0x7f4a7c15,0xc2b2ae35)>>>0;if(m<0x40000000)ks.push(m*P+e[2]);}
    const keys=Float64Array.from(ks).sort();
    for(let q=0;q<keys.length&&put<K.length*LOST_PER;q++){
      const m=Math.floor(keys[q]/P),i=keys[q]-m*P;if(blk[i]||SITE_AT.has(i))continue;
      const isl=isIslet(i),bk=BIOME_KEY[BIOME[i]];
      const fits=K.filter(x=>(cnt[x]||0)<LOST_PER&&(isl?LOST2_KINDS[x].b.includes('islet'):LOST2_KINDS[x].b.includes(bk)));if(!fits.length)continue;
      const k=fits[m%fits.length];cnt[k]=(cnt[k]||0)+1;put++;SITE_AT.set(i,SITES.length);SITES.push({c:i,k,x:siteWord(m>>>3),lost:1});mark(i,6);
    }}}
  /* the Southern Reaches (4 Dec 2026): the new land's own sites, after every site above so no index moves, each draw from
     the new land's hexes alone: ordinary sites (at most SOUTH_SITES), SOUTH_LOST lost places of each kind of both atlases
     (shown as the old ones are, by the old maps), then the lost tribes (TRIBE_N, at most TRIBE_PER of a kind, TRIBE_GAP
     apart), each in the order of a mix of its hashes of its own */
  if(SITE_SOUTH&&SITE_SOUTH.length){
    const add=st=>{SITE_AT.set(st.c,SITES.length);SITES.push(st);};
    const P=2097152,blk=new Uint8Array(MAP.N),vis=new Int32Array(MAP.N);let gen=0;
    const ring=(c,r,f)=>{gen++;vis[c]=gen;f(c);let fr=[c];for(let d=0;d<r;d++){const nx=[];for(const x of fr)for(let k=0;k<6;k++){const j=MAP.nbr[x*6+k];if(j>=0&&vis[j]!==gen){vis[j]=gen;f(j);nx.push(j);}}fr=nx;}};
    const mark=(c,r)=>ring(c,r,j=>{blk[j]=1;});
    /* the tribes are placed first, from the map alone (the referee's list is drawn the same way), and every other site of
       the new land keeps TRIBE_RING hexes from them */
    const tribes=tribeDraw(MAP,BIOME,BIOME_KEY,REG.id,hash,FRONT_N);for(const t of tribes)mark(t.c,TRIBE_RING);
    for(const st of siteSeed(SITE_SOUTH,i=>i,MAP.COLS).slice(0,SOUTH_SITES))if(!SITE_AT.has(st.c)&&!blk[st.c])add(st);
    for(const st of SITES)if(st.c>=FRONT_N)mark(st.c,6);
    const draw=(KS,KD,per,mix,mul)=>{const cnt={},ks=[];let put=0;
      for(const e of SITE_SOUTH){const m=Math.imul(e[1]^mix,mul)>>>0;if(m<0x40000000)ks.push(m*P+e[2]);}
      const keys=Float64Array.from(ks).sort();
      for(let q=0;q<keys.length&&put<KS.length*per;q++){
        const m=Math.floor(keys[q]/P),i=keys[q]-m*P;if(blk[i]||SITE_AT.has(i))continue;
        const isl=isIslet(i),bk=BIOME_KEY[BIOME[i]];
        const fits=KS.filter(x=>(cnt[x]||0)<per&&(isl?KD[x].b.includes('islet'):KD[x].b.includes(bk)));if(!fits.length)continue;
        const k=fits[m%fits.length];cnt[k]=(cnt[k]||0)+1;put++;add({c:i,k,x:siteWord(m>>>3),lost:1});mark(i,6);}};
    draw(LOST_ORDER,LOST_KINDS,SOUTH_LOST,0x2c1b3c6d,0x297a2d39);
    draw(LOST2_ORDER,LOST2_KINDS,SOUTH_LOST,0x6a09e667,0xbb67ae85);
    for(const t of tribes)if(!SITE_AT.has(t.c))add(t);
  }
  /* Terra Incognita (the Map Room's tier III, 2026-12-14), after every site above so no index moves: TI_PER of each
     kind from this grid's own draw (the last of SITE_CAND), in the order of a fourth mix of its hashes */
  {const D=SITE_CAND&&SITE_CAND.length?SITE_CAND[SITE_CAND.length-1]:null;
  if(D){const K=TI_ORDER,cnt={},P=2097152,blk=new Uint8Array(MAP.N),vis=new Int32Array(MAP.N);let gen=0,put=0;
    const mark=(c,r)=>{gen++;blk[c]=1;vis[c]=gen;let fr=[c];for(let d=0;d<r;d++){const nx=[];for(const x of fr)for(let k=0;k<6;k++){const j=MAP.nbr[x*6+k];if(j>=0&&vis[j]!==gen){vis[j]=gen;blk[j]=1;nx.push(j);}}fr=nx;}};
    for(const st of SITES)mark(st.c,6);for(const c of Object.values(MAP.npcLoc))if(c>=0&&c<MAP.N)mark(c,5);
    const ks=[];for(const e of D.cand){const m=Math.imul(e[1]^0x510e527f,0x9b05688c)>>>0;if(m<0x40000000)ks.push(m*P+e[2]);}
    const keys=Float64Array.from(ks).sort();
    for(let q=0;q<keys.length&&put<K.length*TI_PER;q++){
      const m=Math.floor(keys[q]/P),i=keys[q]-m*P;if(blk[i]||SITE_AT.has(i))continue;
      const isl=isIslet(i),bk=BIOME_KEY[BIOME[i]];
      const fits=K.filter(x=>(cnt[x]||0)<TI_PER&&(isl?TI_KINDS[x].b.includes('islet'):TI_KINDS[x].b.includes(bk)));if(!fits.length)continue;
      const k=fits[m%fits.length];cnt[k]=(cnt[k]||0)+1;put++;SITE_AT.set(i,SITES.length);SITES.push({c:i,k,x:siteWord(m>>>3),lost:1});mark(i,6);
    }}}
  SITE_CAND=null;SITE_SOUTH=null;
  Object.assign(SITE_KINDS,LOST_KINDS,LOST2_KINDS,TRIBE_KINDS,TI_KINDS);
}
/* a site the player may see: every ordinary one; a lost place once found by anyone, or when your old maps show its kind */
/* R: the discoveries, for a caller that goes through many sites (each asking builds their key from every nation's record) */
function xpSeen(si,n,R){const st=SITES[si];if(!st)return false;if(!st.lost)return true;if((R||discoveries()).has(si))return true;n=n||S.nation;if(!n)return false;
  /* Terra Incognita (the Map Room's tier III): shown by the Atlas Office's own line, not by the old maps */
  const K=SITE_KINDS[st.k];if(K&&K.ti)return typeof mrTiSeen==='function'&&mrTiSeen(n,K);return xuMapsLv(n)>=K.lv;}

/* ── the outfitters: upgrades to the explorers' kit, bought on the Expeditions page, one in the workshop at a time.
   Five blocks each, in the colours of a city building's upgrades and dearer each time. The first block is open to
   everyone (Old maps needs a Map Room); each block after it needs a building in one of the nation's cities, or one
   upgraded that far (req: k any of these buildings, ug its upgrade blocks, wl a Warehouse's tier as the Cities page
   counts it, 1–5, which is whLevel + 1: Tier 3 is whLevel 2, as for the wh-t3 achievement). n.xu holds the
   blocks fitted ({gear:2,…}), n.xuw the one in the workshop ({k, u, s, d, p}), n.xul the last finished. ── */
const XU_COL=['grey','green','blue','purple','gold'],XU_MUL=[0.4,0.6,0.9,1.3,1.8],XU_H=[1,2,3,5,8];
const XU={
  gear:{n:'Trekking gear',base:{goods:40,iron:20},ic:'M7 21l1-6 3-3-2-5 3-3 3 3 1 4 3 2M5 21h4M14 21h5',
    req:[null,{k:['sawmill']},{k:['mine','orepit']},{k:['outfit']},{k:['outfit'],ug:2}]},
  mules:{n:'Pack mules',base:{food:30,goods:20},ic:'M4 15c0-4 3-7 8-7h3l3-3v5l2 2-2 2h-2v6M8 15v6M12 15v6M4 15v3',
    req:[null,{k:['farm']},{k:['caravan']},{k:['rail']},{k:['caravan'],ug:3}]},
  depots:{n:'Supply depots',base:{timber:40,goods:20},ic:'M3 21V9l9-6 9 6v12M9 21v-6h6v6',
    req:[null,{k:['warehouse']},{k:['harbour']},{k:['caravan']},{k:['warehouse'],wl:3}]},
  rations:{n:'Light rations',base:{food:40,goods:15},ic:'M6 3v8a3 3 0 0 0 6 0V3M9 3v18M17 3c-2 2-2 7 0 9v9',
    req:[null,{k:['farm']},{k:['harbour']},{k:['outfit']},{k:['farm'],ug:3}]},
  nat:{n:'Field naturalists',base:{goods:45,timber:15},ic:'M11 3a6 6 0 1 0 0 12 6 6 0 1 0 0-12zM15.5 15.5L21 21M8 9h6M11 6v6',
    req:[null,{k:['university']},{k:['reserve']},{k:['digs']},{k:['library']}]},
  maps:{n:'Old maps',base:{goods:40,timber:20},ic:'M4 5l5-2 6 2 5-2v16l-5 2-6-2-5 2zM9 3v16M15 5v16',
    req:[{k:['maproom']},{k:['university']},{k:['observ']},{k:['maproom'],ug:2},{k:['maproom'],ug:4}]},
  swift:{n:'Swift parties',base:{food:25,goods:20},ic:'M13 4l-2 6h6l-8 10 2-7H5l8-9',
    req:[null,{k:['market']},{k:['caravan']},{k:['harbour']},{k:['airport']}]},
  team:{n:'A second team',base:{goods:120,iron:40,food:60},max:1,mul:[1],h:[12],ic:'M8 11a3 3 0 1 0 0-6 3 3 0 1 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 1 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M12 20c0-3 2-5 4-5s6 2 6 5',
    req:[{k:['xclub']}]}
};
const XU_KEYS=Object.keys(XU),xuMax=k=>XU[k].max||5,XU_TOTAL=XU_KEYS.reduce((a,k)=>a+xuMax(k),0);
/* blocks fitted, counting one whose time in the workshop is up before the save that writes it */
function xuLv(n,k,now){if(!n||!XU[k])return 0;let L=(n.xu&&n.xu[k])|0;const w=n.xuw;if(w&&w.k===k&&!w.x&&w.d<=(now||Date.now()))L=Math.max(L,w.u|0);return clamp(L,0,xuMax(k));}
const xuAll=(n,now)=>XU_KEYS.reduce((a,k)=>a+xuLv(n,k,now),0);
function xuCost(k,i){const U=XU[k],m=(U.mul||XU_MUL)[i],o={};for(const r in U.base)o[r]=Math.max(1,Math.round(U.base[r]*m));return o;}
const xuHours=(k,i)=>(XU[k].h||XU_H)[i];
/* what a block needs, in words: "a Sawmill", "an Iron Mine or Ore Pits", "a Map Room upgraded to green", "a Warehouse at Tier 3" */
function xuArt(nm){return /s$/.test(nm)?nm:(/^(?:[AEIO]|U(?!ni))/.test(nm)?'an ':'a ')+nm;}
function xuReqText(req){
  if(!req)return '';const nm=req.k.map(k=>BUILDINGS[k]?BUILDINGS[k].n:k),one=xuArt(nm[0])+(nm.length>1?' or '+nm.slice(1).join(' or '):'');
  return one+(req.ug?' upgraded to '+XU_COL[req.ug-1]:'')+(req.wl?' at Tier '+req.wl:'');
}
/* the first of the nation's buildings that meets a requirement: {c, b} */
function xuHave(n,req,now){
  if(!req)return {};now=now||Date.now();
  for(const c of cityList(n))for(const b of c.b||[]){if(!req.k.includes(b.k)||!(b.d<=now))continue;
    if(req.ug&&(b.tr>=2?5:cxUps(b,now))<req.ug)continue;if(req.wl&&whLevel(b,now)+1<req.wl)continue;return {c,b};}
  return null;
}
/* the effects */
const XU_TERR=[['farmland','polder','hills'],['forest','marsh'],['mountain'],['arid','islet']];
function xuGear(n,tr){const L=xuLv(n,'gear');if(!L)return 0;const g=XU_TERR.findIndex(a=>a.includes(tr));return (g>=0&&g<Math.min(L,4)?1:0)+(L>=5?1:0);}
/* tier II (xb: the blocks of a line, "the outfitters, tier II" below) and tier III (x3, "the outfitters, tier III") add to
   some of them */
const xuTimeK=n=>(1-0.06*xuLv(n,'mules')-0.03*xb(n,'mules','camel')-0.03*x3(n,'mules','engine'))*(1-rsFxN(n).xt);
const xuReach=n=>3*xuLv(n,'depots')+2*xb(n,'depots','long')+xb(n,'depots','allied')+x3(n,'depots','colony');
const xuCostK=n=>1-0.08*xuLv(n,'rations')-0.04*xb(n,'rations','hard');
/* an expedition's price of one supply: Field Kitchens take 3% more off the food for each block, and all of the oil at gold III */
function xuResK(n,r){const k=xuCostK(n),f=x3(n,'rations','kitchen');return r==='food'?k-0.03*f:r==='oil'&&f>=5?0:k;}
const xuCurio=n=>0.06*xuLv(n,'nat')+0.03*xb(n,'nat','coll')+0.02*x3(n,'nat','cur');
function xuParty(n){const L=xuLv(n,'swift');return {t:(L>=3?0.8:L>=1?0.9:1)-0.04*xb(n,'swift','out')-0.04*x3(n,'swift','air'),cd:Math.max(5,(L>=4?20:L>=2?25:30)-2*xb(n,'swift','turn')-x3(n,'swift','twin'))*60000,roll:L>=5?1:0};}
/* the blocks in words: what the block at index i adds, and what the track does now with L blocks */
function xuLvText(k,i){
  switch(k){
    case 'gear':return ['+1 roll in farmland and hills','+1 roll in forest and marsh','+1 roll in the mountains','+1 roll in arid land and on islets','+1 more everywhere'][i];
    case 'mules':return `−${6*(i+1)}% journey time`;
    case 'depots':return `+${3*(i+1)} hexes of reach`;
    case 'rations':return `−${8*(i+1)}% food and oil per expedition`;
    case 'nat':return `${6*(i+1)}% chance of a curio on each first find`;
    case 'maps':{const K=LOST_KINDS[LOST_ORDER[i]];return K?sitePl(K.n)+' on your map':'';}
    case 'swift':return ['fleeting parties travel 10% faster','parties rest 25 minutes, not 30','parties travel 20% faster','parties rest 20 minutes','+1 on every party’s roll'][i];
    case 'team':return 'two expeditions out at once';
  }
  return '';
}
function xuNowText(n,k,L){
  if(!L)return 'Nothing yet.';
  switch(k){
    case 'gear':{const t=['farmland and hills','forest and marsh','the mountains','arid land and islets'].slice(0,Math.min(L,4));return `+1 roll in ${list(t)}${L>=5?', and +1 more everywhere':''}.`;}
    case 'maps':return `Shows ${list(LOST_ORDER.slice(0,L).map(q=>sitePl(LOST_KINDS[q].n)))}.`;
    case 'swift':{const P=xuParty({xu:{swift:L}});return `Fleeting parties travel ${Math.round((1-P.t)*100)}% faster and rest ${P.cd/60000} minutes${P.roll?', with +1 on the roll':''}.`;}
    case 'team':return 'Two expeditions can be out at once.';
  }
  return cap1(xuLvText(k,L-1))+'.';
}
const SITE_NAME_MAX=40;
function siteDefault(si){const s=SITES[si],K=SITE_KINDS[s.k],name=K.dn.replace('{X}',s.x);return name.length<=SITE_NAME_MAX?name:`${s.x} ${K.n}`;}
function siteTerr(si){const c=SITES[si].c;return isIslet(c)?'islet':BIOME_KEY[BIOME[c]]||'farmland';}
let discMemo={k:'',v:null};
function discoveries(){
  const docs=tradeDocs(),k=RACE.rev+'#'+docs.map(([id,d])=>id+':'+(d.updatedAt||0)+':'+((d.disc||[]).length)).join('|');
  if(discMemo.k===k&&discMemo.v)return discMemo.v;
  const best=new Map(),finds=new Map();
  for(const [id,d] of docs)for(const e of d.disc||[])if(e.o==='found'||e.o==='great')finds.set(e.s,(finds.get(e.s)||0)+1);
  for(const [id,d] of docs)for(const e of d.disc||[]){if(e.o!=='found'&&e.o!=='great')continue;const t=finds.get(e.s)>1?raceT(id,'s'+e.s,e.t,d):e.t,b=best.get(e.s);if(!b||t<b.t||(t===b.t&&id<b.id))best.set(e.s,{id,t,nm:e.nm||'',name:d.name});}
  discMemo={k,v:best};return best;
}
function siteName(si){const r=discoveries().get(si);return r&&r.nm?r.nm:siteDefault(si);}
function siteLabel(si){return discoveries().has(si)?siteName(si):'Rumoured '+SITE_KINDS[SITES[si].k].n.toLowerCase();}
function explored(n){return ((n&&n.disc)||[]).length+((n&&n.discArc)||[]).length+(n&&n.exp?1:0)+(n&&n.exp2?1:0)+(n&&n.exp3?1:0);}
function discovered(n){return ((n&&n.disc)||[]).filter(e=>e.f).length+((n&&n.discArc)||[]).filter(e=>e.f).length;}
function expBack(n,now){return !!expBackTeam(n,now);}
/* the team that is home with a report: 1, 2 (the second team), 3 (the third, tier III) or 0 */
function expBackTeam(n,now){now=now||Date.now();if(!n)return 0;if(n.exp&&n.exp.t1<=now)return 1;if(n.exp2&&n.exp2.t1<=now)return 2;if(n.exp3&&n.exp3.t1<=now)return 3;return 0;}
const xpTeamOpen=n=>xuLv(n,'team')>=1;
/* the third team: tier III's one block for A second team ("the outfitters, tier III") */
const xpTeam3Open=n=>xpTeamOpen(n)&&xu3Lv(n,'team')>=1;
/* a team's field on the record: 1 exp, 2 exp2, 3 exp3 */
const XP_TEAM_F=['','exp','exp2','exp3'];
/* the team free to set out: 1, 2, 3 or 0 when every team is out */
function expFree(n){if(!n)return 0;if(!n.exp)return 1;if(xpTeamOpen(n)&&!n.exp2)return 2;if(xpTeam3Open(n)&&!n.exp3)return 3;return 0;}
/* distance from a nation's land to a cell, in hexes */
function expDist(T,i,cell){let best=Infinity;for(const c of ownCells(T,i)){const d=hexDist(c,cell);if(d<best)best=d;if(!d)break;}return best;}
function expRange(n){return EXP_RANGE+(pol(n).navalFleet?15:0)+xuReach(n);}
function expCost(d){return {food:6+Math.round(d*0.5),oil:3+Math.round(d*0.25)};}
function expMinutes(d){return 30+d*4;}
function expParts(n,si,T){
  const s=n.s,p=pol(n),st=SITES[si],tr=siteTerr(si),mi=T.byId[myId()],o=T.owner[st.c],d=mi===undefined?99:expDist(T,mi,st.c),out=[];
  const sci=Math.floor(s.sci/20),edu=Math.floor(s.edu/25);if(sci)out.push(['science',sci]);if(edu)out.push(['education',edu]);
  if(p.mountainTroops&&(tr==='mountain'||tr==='hills'))out.push(['mountain troops',3]);
  if(p.navalFleet&&tr==='islet')out.push(['the navy',3]);
  if(cabTrait(n,'genius'))out.push(['a genius in the cabinet',2]);
  {const g=xuGear(n,tr);if(g)out.push(['trekking gear',g]);}
  const tr2=Math.min(2,((n.disc||[]).filter(e=>e.s===si&&e.o==='traces').length));if(tr2)out.push(['earlier traces',tr2*2]);
  if(o>=0&&o!==mi)out.push(['foreign soil',-2]);
  if(d>30)out.push(['a long journey',-1]);
  for(const h of EXP_MODS){try{const r=h(n,si,T);if(Array.isArray(r))for(const p of r)if(Array.isArray(p)&&typeof p[0]==='string'&&Number.isFinite(p[1]))out.push([p[0],p[1]]);}catch(e){}}
  return out;
}
function expPlan(n,si){
  const T=territory(),mi=T.byId[myId()],st=SITES[si];if(mi===undefined)return {why:'Settle on the map first.'};
  /* the outfitters: rations make it cheaper, mules quicker (dc: a lost place has its own difficulty) */
  const d=xuDist(n,T,mi,st.c),cost=Object.fromEntries(Object.entries(expCost(d)).map(([r,v])=>{const ck=xuResK(n,r);return [r,ck>0?Math.max(1,Math.round(v*ck)):0];})),mins=Math.max(10,Math.round(expMinutes(d)*xuTimeK(n)*xuWayK(n,d))),parts=expParts(n,si,T),mod=parts.reduce((a,p)=>a+p[1],0),dc=SITE_KINDS[st.k].dc||SITE_DC[siteTerr(si)]||10,g=xuGreatAt(n),al=x3(n,'gear','alpine');
  const o=T.owner[st.c],owner=o>=0&&o!==mi?T.list[o]:null,lack=lacking(cost,stockNow(n));
  let why='';
  if(discoveries().has(si)&&discoveries().get(si).id===myId())why='You discovered this yourself.';
  else if(!xpSeen(si,n))why='None of your maps shows the way there.';
  else if(!expFree(n))why=xpTeam3Open(n)?'All three of your teams are out. One can set out again when it is home.':xpTeamOpen(n)?'Both your teams are out. One can set out again when it is home.':'Your expedition is still out. Only one can travel at a time.';
  else if((n.exp&&n.exp.s===si)||(n.exp2&&n.exp2.s===si)||(n.exp3&&n.exp3.s===si))why='One of your teams is already bound there.';
  else if(d>expRange(n))why=`Out of reach: ${d} hexes away, and your explorers can travel ${expRange(n)}.${pol(n).navalFleet?'':' A navy would add 15.'}`;
  else if(lack.length)why=`You need ${list(lack)} more.`;
  else if(owner&&warWith(owner.id).war)why=`You are at war with ${owner.n.name}, so your explorers cannot cross its land until there is peace.`;
  return {d,cost,mins,parts,mod,dc,g,al,owner,why,T};
}
function sendExpedition(si){
  const n0=S.nation;if(!n0||!SITES[si])return;
  const P=expPlan(n0,si);if(P.why){toast(P.why);return;}
  const team=expFree(n0),now=Date.now(),n=clone(n0),hold=expDepart(n0,n,team,si,P,now,now);
  commit(n);S.expShow=null;S.mapSite=null;render();
  toast(`${team===3?'Your third team':team===2?'Your second team':'The expedition'} has set out for ${siteLabel(si).replace(/^Rumoured /,'the rumoured ')}. It returns in ${fmtDur(P.mins*60000)}.${xphSaid(hold.length)}`);
}
/* a team sets out for site si as plan P says: its food and oil paid now, its record written with the die cast now. t0 is
   when it set out: now, or, by the Expedition Office's standing orders (the Map Room's tier III), the moment the team got
   home. A survey of the site (the Survey Bureau) is used up. What it holds of the land (expHold) is returned */
function expDepart(n0,n,team,si,P,t0,now){
  const st=stockNow(n,now);for(const r of RES)st[r]-=P.cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n[XP_TEAM_F[team]]={s:si,t0,t1:t0+P.mins*60000,r:1+Math.floor(Math.random()*20),m:P.mod,dc:P.dc,f:P.owner?P.owner.id:'',...(P.g===5?{g:5}:{}),...(P.al?{al:P.al}:{}),c:{food:P.cost.food|0,oil:P.cost.oil|0}};
  const hold=expHold(n0,si,P);xphAdd(n,hold,now);if(typeof mrSurveyUse==='function')mrSurveyUse(n,si,now);
  return hold;
}
/* the recent claims an expedition needs to reach site si (xpHoldFor), measured as expPlan measures it */
function expHold(n,si,P){const T=P&&P.T,mi=T&&T.byId[myId()],c=SITES[si]&&SITES[si].c;if(mi===undefined||c==null)return [];return xpHoldFor(T,c,expRange(n),T2=>xuDist(n,T2,mi,c));}
/* what sending a team does to the land it needs: k hexes held (in the card before, in the toast after) */
const xphSaid=k=>k?` ${k===1?'The hex':`The ${k} hexes`} you claimed to reach it ${k===1?'stays':'stay'} yours now and can no longer be released.`:'';
const xphHint=k=>k?`<p class="hint" style="margin-top:10px">Only land you claimed in the last 24 hours brings this within reach. Send a team and ${k===1?'that hex stays':`those ${k} hexes stay`} yours: ${k===1?'it':'they'} can no longer be released.</p>`:'';
const EXP_TABLE=[['1','Lost in the wilds','lost'],['5 or more short','Came home empty-handed','lost'],['1 to 4 short','Found traces: +2 next time','traces'],['Level, or up to 5 over','Discovery','found'],['6 or more over, or a 20','Remarkable discovery','great']];
/* g: how far over is remarkable, 6 (5 with Surveyors' Kit at gold II, stamped on the expedition when it sets out); al: the
   Alpine Kit's blocks (tier III), stamped likewise: a roll 1 short is found all the same on a 10% chance for each block
   (xuAlpine, from the expedition's own seed), and up to 2 short always at gold III */
function expOutcome(e){const eff=e.r+e.m;if(e.r===1)return 'lost';if(e.r===20||eff>=e.dc+(e.g===5?5:6))return 'great';if(eff>=e.dc)return 'found';
  if(e.al>0&&xuAlpine(e,e.dc-eff))return 'found';return eff>=e.dc-4?'traces':'lost';}
function resolveExp(n,e,now){
  const si=e.s,st=SITES[si],K=SITE_KINDS[st.k],o=expOutcome(e),R=discoveries(),prev=R.get(si),first=(o==='found'||o==='great')&&(!prev||prev.t>e.t1||(prev.t===e.t1&&prev.id===myId()));
  const rep={s:si,r:e.r,m:e.m,dc:e.dc,g:e.g,al:e.al,o,first,by:prev&&!first?prev.name:'',notes:[]};
  const owner=e.f?findNation(e.f):null,oname=owner?owner.n.name:'';
  const entry={s:si,t:e.t1,o,nm:''};if(first)entry.f=1;
  if(o==='found'||o==='great'){
    if(first){
      /* tier II at the outfitters: Surveyors' Kit (remarkable), Treasure Maps (lost places), Lecturers (the figures) and
         Heavy Packs (the stock) bring more; a figure that falls (an oil seep's environment) falls only as before */
      const k=o==='great'?1.5:1,F=xuFindK(n,K,o),eff={};rep.fk=F.e;for(const [s,v] of Object.entries(K.e))eff[s]=Math.round(v*(v>0?F.e:k)*10)/10;applyEffects(n,eff);
      if(K.stock){const sk=stockNow(n,now);for(const [r,v] of Object.entries(K.stock))sk[r]=stockLimit(n,r,sk[r]+v*F.s,sk[r]);n.stock=roundStock(sk);n.stockAt=now;n._stockSet=true;rep.notes.push(`The expedition brought back ${costText(Object.fromEntries(Object.entries(K.stock).map(([r,v])=>[r,Math.round(v*F.s)])))}.`);}
      xuNotes(n,si,now,rep);
      if(K.land||o==='great'){const want=(K.land||0)+(o==='great'?1:0),add=addBonusCredits(n,want);rep.notes.push(add?`${add===1?'A bonus land credit':add+' bonus land credits'} for the map.`:'No bonus land credit: your nation already holds the most bonus credits allowed.');}
      /* a curio for the Museum: always from a lost place, otherwise by the Field naturalists' chance */
      {const ch=K.lost?1:K.tribe?0:xuCurio(n);if(ch>0&&Math.random()<ch){if(!(n.xcu||[]).includes(st.k)){n.xcu=(n.xcu||[]).concat(st.k);const it=typeof COL_BY_ID!=='undefined'&&COL_BY_ID['xc-'+st.k];rep.curio=st.k;rep.notes.push(`A curio for the Museum of Progress: ${it?it.n:'a souvenir of the find'}.`);xuCurio2(n,e,rep);}
        /* tier III: Specimen Trade sells one the Museum already has */
        else xuSpecimen(n,e,now,rep);}}
      const fo=ISSUES.find(i=>i.fo&&i.site===st.k);if(fo){n.chain=(n.chain||[]).filter(c=>c.id!==fo.id).concat({id:fo.id,at:now+2*3600e3,si});rep.notes.push('Word of the find is spreading. Expect the consequences on your desk within a couple of hours.');}
      n.log.unshift({t:now,k:'disc',a:String(si),fx:siteDefault(si)});
    }else if(!(n.disc||[]).some(x=>x.s===si&&(x.o==='found'||x.o==='great')))applyEffects(n,{tour:1,culture:1});else rep.notes.push('Your explorers had been here before, so nobody was much impressed.');
    xuPacks(n,now,rep);xuProspect(n,e,o,rep);if(typeof mrTiGold==='function')mrTiGold(n,e,o,rep);
  }
  xuHome(n,now,rep);
  /* Emergency Stores (tier II rations): a lost expedition gives back some of its food and oil, and from blue II nobody minds */
  if(o==='lost'){xuStores(n,e,now,rep);if(!xuCalm(n))applyEffects(n,{happy:-1});}
  if(owner){const hit=Math.round((o==='lost'?-8:o==='traces'?-4:-3)*xuGwK(n));
    if(hit<0){n.gw={...(n.gw||{})};n.gw[e.f]=clamp((n.gw[e.f]||0)+hit,-GW_MAX,GW_MAX);rep.notes.push(`${oname} did not enjoy explorers tramping across its land: ${gwWord(n.gw[e.f]).toLowerCase()} (${hit} goodwill).`);if(!owner.npc)n.log.unshift({t:now,k:'incident',a:e.f,b:oname,fx:siteLabel(si)});}
    else rep.notes.push(`Your envoys smoothed things over with ${oname}: no goodwill lost.`);}
  {const all=[entry].concat(n.disc||[]),firsts=all.filter(x=>x.f),rest=all.filter(x=>!x.f).slice(0,60);n.disc=all.filter(x=>x.f||rest.includes(x));}n.log=n.log.slice(0,60);
  return rep;
}
function hearReport(team){
  const n0=S.nation,now=Date.now();if(S.expRolling)return;team=team===3||team===2||team===1?team:expBackTeam(n0,now);const f=XP_TEAM_F[team]||'exp';
  if(!n0||!n0[f]||n0[f].t1>now)return;
  const n=clone(n0),back=n[f],rep=resolveExp(n,back,now);rep.team=team;n[f]=null;
  /* the Expedition Office (the Map Room's tier III): the next trip planned sets out, dated from when this team got home */
  if(typeof mrOrdersGo==='function')try{mrOrdersGo(n,back,now,rep);}catch(e){}
  commit(n);
  S.expShow=rep;S.siteName=rep.first?siteDefault(rep.s):'';S.expRolling=true;render();
  const done=()=>{S.expRolling=false;render();redrawMaps();};
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce||(typeof axNoFlash==='function'&&axNoFlash())){done();return;}
  let k=0;const t=setInterval(()=>{const el=document.getElementById('die-n');if(el)el.textContent=String(1+Math.floor(Math.random()*20));if(++k>=14){clearInterval(t);done();}},70);
}
function cleanName(v){return String(v||'').replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,SITE_NAME_MAX);}
function nameSite(si,v){
  if(SITES[si]&&SITE_KINDS[SITES[si].k].tribe)return; /* a lost tribe keeps its own name (the referee knows it by it) */
  const nm=cleanName(v);if(nm.length<2){toast('Give it a name of at least two letters.');return;}
  const n=clone(S.nation),e=(n.disc||[]).find(x=>x.s===si&&x.f);if(!e)return;
  e.nm=nm;commit(n);S.siteEdit=null;S.siteName='';discMemo.k='';render();redrawMaps();toast(`${nm} is on every map in ${REGION}.`);
}
/* ───────── the Expeditions page (Map › Expeditions) ─────────
   The expedition and the fleeting party side by side at the top, then where to go next (rumours and fleeting finds
   in one list, with a small map of your reach), how the roll works, the register of discoveries and the logbook. On a
   phone the last three are tabs. The odds, finds, route and rivals are plain functions (test/expeditions-page.test.mjs). */
/* one glyph for each kind of site, on a 24-unit grid: on the page, on the small map, on the world map close up and
   on the postcard */
const XP_IC={
  falls:'M3 6h9v2M12 8c0 4 1 7 1 11M15 8c0 4 1 7 1 11M18 8v11M3 20h18',
  peak:'M2 19l7-11 3.5 4.5L16 7l6 12zM14.3 9.6L16 7l1.8 3.3',
  ruins:'M3 20h18M5 20V9M9 20v-7M15 20V8M19 20v-5M4 9h2.5M14 8h2.5',
  idol:'M8 20V9a4 4 0 0 1 8 0v11M10 11.5h.5M13.5 11.5h.5M10 15.5h4M3 20.5c4-1 14-1 18 0',
  grove:'M8 21v-6M16 21v-7M4 11a4 4 0 1 0 8 0 4 4 0 1 0-8 0M11 9a5 5 0 1 0 10 0 5 5 0 1 0-10 0',
  meteor:'M11 15a4 4 0 1 0 8 0 4 4 0 1 0-8 0M3 3l8 8M7 3l5 5M3 7l5 5',
  springs:'M3 19c2-1.5 3.5 1.5 6 0s3.5 1.5 6 0 3.5 1.5 6 0M8 14c-1.2-2 1.2-3 0-5.5M12 14c-1.2-2 1.2-3 0-5.5M16 14c-1.2-2 1.2-3 0-5.5',
  wreck:'M3 15l3 5h12l3-5zM12 15V4l6 8h-6',
  colony:'M3 13c4-1 6-5 9-5s5 4 9 5c-4 .5-6 3-9 3s-5-2.5-9-3zM12 8V5',
  cave:'M2 20h20M3 20c0-8 4-13 9-13s9 5 9 13M8 20c0-4 2-7 4-7s4 3 4 7',
  valley:'M2 7l6 8 4-3 4 3 6-8M8 19h8M6 16.5h12',
  seep:'M12 3c3 5 6 8 6 11a6 6 0 0 1-12 0c0-3 3-6 6-11zM9.5 14.5a2.5 2.5 0 0 0 2.5 2.5',
  stones:'M3 20h18M5 20v-8M8 20v-8M4 12h5M11 20V9M14 20V9M10 9h5M17 20v-7M20 20v-7M16 13h5',
  monastery:'M3 21V5l5 3v13M11 21v-8l4-3 4 3v8M14 21v-3h2v3M15 10V7',
  cove:'M3 18h18M5 18l2-6h10l2 6M12 12V4l5 4h-5M8 21h8',
  petrified:'M7 21V11M7 13l-3-3M7 14l3-3M17 21V8M17 11l-3-3M17 12l3-2M3 21h18',
  icecave:'M2 20l5-11 3 4 2-6 3 5 2-3 5 11zM9 20l3-5 3 5',
  temple:'M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 18h18M2 21c3-1.5 5 1.5 8 0s5 1.5 8 0 3 1 4 0',
  observatory:'M4 20h16M6 20v-7a6 6 0 0 1 12 0v7M12 7l5-4M10 20v-4h4v4',
  /* the lost tribes: a reed hut on the water, a felt tent with a pennant, a cliff with doorways and a ladder, a hut under a
     tree, a well and a caravan's load, a canoe on the waves */
  reed:'M4 15V5M7 15V8M10 15V4M13 15l4-6 4 6zM2 15h20M3 19c2-1 4 1 6 0s4 1 6 0 4 1 6 0',
  horse:'M3 19h18M5 19v-5l7-5 7 5v5M10 19v-3h4v3M12 9V3l5 2-5 2',
  cliff:'M3 21V4h11l3 17zM6 8h2M10 8h2M6 13h2M10 15h2M19 21V10M22 21V10M19 13h3M19 17h3',
  forest:'M7 21v-4M3 17l4-13 4 13zM13 21v-6l4-3 4 3v6M16 21v-3h2v3',
  salt:'M2 21h20M4 21v-5a4 4 0 0 1 8 0v5M8 12V8M6 8h4M15 21l2-9 2 9M14 12h6',
  fisher:'M3 13h18l-3 4H6zM12 13V4l5 7h-5M3 21c2-1 4 1 6 0s4 1 6 0 4 1 6 0'
};
/* a lost place on a map: a gold diamond, with its glyph close up */
function xpDiamond(g,x,y,r,col,k,glyph){const dk=rlfDark(col),gold=dk?'#f0c445':'#a87a10';g.save();g.translate(x,y);g.beginPath();g.moveTo(0,-r*1.25);g.lineTo(r*1.25,0);g.lineTo(0,r*1.25);g.lineTo(-r*1.25,0);g.closePath();g.fillStyle=col.sheet;g.fill();g.lineWidth=2;g.strokeStyle=gold;g.stroke();
  if(glyph){g.scale(r/19,r/19);g.translate(-12,-12);g.lineWidth=2.6*19/r/1.6;g.lineCap='round';g.lineJoin='round';g.strokeStyle=gold;g.stroke(xpPath(k));}g.restore();}
const xpGlyph=(k,cls)=>`<span class="xp-glyph${cls?' '+cls:''}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${XP_IC[k]||XP_IC.stones}"/></svg></span>`;
const XP_P2D={};
function xpPath(k){return XP_P2D[k]||(XP_P2D[k]=new Path2D(XP_IC[k]||XP_IC.stones));}
/* the outcomes in order, with their short names and the colour of their part of the bar */
const XP_ORDER=['lost','traces','found','great'],XP_OUT={lost:['Lost','xp-z0'],traces:['Traces','xp-z1'],found:['Discovery','xp-z2'],great:['Remarkable','xp-z3']};
/* the chance of each outcome for a d20 plus mod against dc, in whole percents (each face is 5%), and of finding it */
function expOdds(mod,dc,g,al){const o={lost:0,traces:0,found:0,great:0};for(let r=1;r<=20;r++){const k=expOutcome({r,m:mod,dc,g,al:al>=5?5:0});
    /* the Alpine Kit's chance on a roll 1 short, below gold III */
    if(al>0&&al<5&&r>1&&r+mod===dc-1&&k!=='found'){const f=0.5*al;o.found+=f;o[k]+=5-f;}else o[k]+=5;}
  for(const k in o)o[k]=Math.round(o[k]);o.find=o.found+o.great;return o;}
/* the die's faces in runs of one outcome, lowest face first: [[outcome, faces]] */
function expRuns(mod,dc,g,al){const out=[];for(let r=1;r<=20;r++){const k=expOutcome({r,m:mod,dc,g,al:al>=5?5:0}),l=out[out.length-1];if(l&&l[0]===k)l[1]++;else out.push([k,1]);}return out;}
function xpOddsHTML(mod,dc,g,al){
  const o=expOdds(mod,dc,g,al),R=expRuns(mod,dc,g,al),K=XP_ORDER.filter(k=>o[k]),words=K.map(k=>`${XP_OUT[k][0].toLowerCase()} ${o[k]}%`);
  return `<div class="xp-odds"><span class="xp-pct">${o.find}%</span><span class="xp-bar" role="img" aria-label="${o.find}% to find it: ${words.join(', ')}">${R.map(([k,f])=>`<i class="${XP_OUT[k][1]}" style="flex-grow:${f}"></i>`).join('')}</span><span class="xp-pl">to find it</span><span class="xp-ot" aria-hidden="true">${K.map(k=>`${XP_OUT[k][0].toLowerCase()} ${o[k]}`).join(' · ')}</span></div>`;
}
/* what a first find brings: its effects on the census, goods and land; a remarkable find multiplies the effects and goods by 1.5 */
const XP_SN={sci:'science',wealth:'prosperity',env:'environment',relig:'religion',weird:'weirdness',tour:'tourism',culture:'culture',happy:'happiness',health:'health'};
function xpFinds(k,mult,neg){
  const K=SITE_KINDS[k],m=mult||1,out=[];if(!K)return out;
  for(const [s,v] of Object.entries(K.e||{})){const x=Math.round(v*(v<0&&neg?neg:m)*10)/10;if(!x)continue;out.push({t:(x>0?'+':'−')+fmtAmt(Math.abs(x))+' '+(XP_SN[s]||(STATS[s]?STATS[s].n.toLowerCase():s)),neg:x<0});}
  if(K.stock)for(const [r,v] of Object.entries(K.stock))out.push({t:Math.round(v*m)+' '+resName(r),r});
  if(K.land)out.push({t:K.land===1?'a land credit':K.land+' land credits',land:1});
  return out;
}
/* other nations' expeditions out to a site. n.exp, with its roll, stays in the private half of a record (src/shim.js),
   so a nation that sends one also writes n.xb, where it went and when it gets back, in the shared half */
function xpRivals(si,now){
  const out=[];
  for(const [id,d] of tradeDocs()){if(id===myId()||!d||!d.xb)continue;for(const x of [].concat(d.xb)){if(!x||x.s!==si||!Number.isFinite(x.t)||x.t<now-2*DAY)continue;out.push({id,name:String(d.name||'Another nation'),t:x.t});}}
  return out.sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));
}
/* the race in words, against your own return time (mine): would is for an expedition not yet sent */
function xpRivalText(R,mine,now,would){
  if(!R||!R.length)return null;const r=R[0],more=R.length>1?` (and ${R.length-1} more)`:'';
  if(r.t<=now)return {warn:true,t:`${r.name}’s expedition${more} is already back from here, and its report is not in yet`};
  if(r.t<=mine)return {warn:true,t:`${r.name}’s expedition${more} is bound here too, and gets back ${fmtDur(mine-r.t)} before yours${would?' would':''}`};
  return {warn:false,t:`${r.name}’s expedition is bound here too, but yours ${would?'would get':'gets'} back ${fmtDur(r.t-mine)} sooner`};
}
NORM_HOOKS.push((n,d)=>{const L=[].concat((d&&d.xb)||[]).filter(x=>x&&typeof x==='object'&&Number.isInteger(x.s)&&x.s>=0&&x.s<SITES.length&&Number.isFinite(x.t)&&x.t>0).slice(0,3).map(x=>({s:x.s,t:x.t}));if(L.length)n.xb=L;});
/* the route on the expedition card: one curve from the capital to the site (two cubic Béziers in a 600 by 96 box),
   cut where the party is by the share of its length travelled */
let XPR=null;
function xpRoutePts(){
  if(XPR)return XPR;const C=[[30,55],[160,10],[260,85],[380,45],[500,5],[520,30],[556,40]],pts=[];
  for(let sg=0;sg<2;sg++){const [a,b,c,d]=C.slice(sg*3,sg*3+4);for(let i=sg?1:0;i<=24;i++){const t=i/24,u=1-t;pts.push([u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]]);}}
  const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  XPR={pts,L};return XPR;
}
function xpRoute(p){
  const {pts,L}=xpRoutePts(),at=clamp(p,0,1)*L[L.length-1];let i=1;while(i<pts.length-1&&L[i]<at)i++;
  const f=L[i]>L[i-1]?clamp((at-L[i-1])/(L[i]-L[i-1]),0,1):0,x=pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,y=pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f,q=v=>v[0].toFixed(1)+','+v[1].toFixed(1);
  return {done:pts.slice(0,i).map(q).concat(q([x,y])).join(' '),rest:[q([x,y])].concat(pts.slice(i).map(q)).join(' '),x:+x.toFixed(1),y:+y.toFixed(1)};
}
function xpRouteSVG(n,e,now,d){
  const p=clamp((now-e.t0)/Math.max(1,e.t1-e.t0),0,1),r=xpRoute(p),k=SITES[e.s].k;
  return `<svg class="xp-route" viewBox="0 0 600 96" role="img" aria-label="The route from ${esc(n.capital||'your capital')} to ${esc(siteLabel(e.s).replace(/^Rumoured /,'the rumoured '))}" data-live="xproute" data-s="${e.t0}" data-d="${e.t1}" data-hx="${d}">
    <path class="xp-r-bed" d="M0 78 C 80 70, 140 86, 220 76 S 380 68, 460 80 S 560 72, 600 76"/><polyline class="xp-r-rest" points="${r.rest}"/><polyline class="xp-r-done" points="${r.done}"/>
    <circle class="xp-r-cap" cx="30" cy="55" r="6"/><circle class="xp-r-halo" cx="${r.x}" cy="${r.y}" r="16"/><circle class="xp-r-m" cx="${r.x}" cy="${r.y}" r="8.5"/><circle class="xp-r-dot" cx="${r.x}" cy="${r.y}" r="3"/>
    <circle class="xp-r-site" cx="568" cy="40" r="18"/><g class="xp-r-g" transform="translate(558 30) scale(.84)"><path d="${XP_IC[k]}"/></g>
    <text class="xp-r-t" x="30" y="88">${esc(n.capital||'Home')} · left ${fmtTime(e.t0)}</text><text class="xp-r-t" x="594" y="88" text-anchor="end">back ${fmtTime(e.t1)}</text></svg>`;
}
const xpHexes=(p,d)=>`${Math.round(clamp(p,0,1)*d)} of ${d} ${d===1?'hex':'hexes'}`;
/* the die with a seal on it: the result is decided, and kept until the party is home */
function xpSealed(cls){return `<div class="xp-die${cls?' '+cls:''}">${dieHTML('?','')}<span class="xp-seal" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5zM12 14.5v2"/></svg></span></div>`;}
const xpThe=si=>siteLabel(si).replace(/^Rumoured /,'the rumoured ');
const xpPill=(t,cls)=>`<span class="xp-pill${cls?' '+cls:''}">${t}</span>`;
const xpDur=ms=>fmtDur(ms).replace(/ /g,' ');
/* the expedition's card: at base camp (with the best odds within reach), in the field, back home, or the report */
/* the best rumour to send a free team to: the highest chance, then the nearest */
function xpBest(plans){return plans.filter(x=>!x.P.why).map(x=>({...x,o:expOdds(x.P.mod,x.P.dc,x.P.g,x.P.al)})).sort((a,b)=>b.o.find-a.o.find||a.P.d-b.P.d)[0]||null;}
const xpSendTo=b=>`<button class="btn" type="button" data-act="exp-send" data-s="${b.si}">Send to ${esc(xpThe(b.si).replace(/^the rumoured /,'the '))}</button>`;
/* the expedition's card: the first team at base camp (with the best odds within reach), in the field, back home, or
   the report; and, once the outfitters have raised one, the second team underneath */
function xpExpCard(n,now,plans,line){
  const rg=expRange(n),two=xpTeamOpen(n),three=xpTeam3Open(n),hd=`<div class="xp-hd"><p class="eyebrow">${two?'Your expeditions':'Your expedition'}</p>${xpPill(`${three?'Three teams':two?'Two teams':'One at a time'} · ${rg}-hex reach`)}</div>`,pl=line?`<p class="xp-pline">${line}</p>`:'';
  if(S.expRolling||S.expShow)return `<section class="xp-card xp-exp xp-wide" aria-labelledby="xp-exp-h">${hd}${xpReportHTML(S.expShow,S.expRolling)}</section>`;
  const b=xpBest(plans);let st,more='';
  if(n.exp){const e=n.exp,si=e.s;
    if(e.t1<=now){st=`<div class="xp-st">${xpSealed('xp-back')}<div class="xp-st-t"><p class="eyebrow xp-eb-s">Back home</p><h2 class="xp-h" id="xp-exp-h">The expedition to ${esc(xpThe(si))} has returned</h2><p class="xp-lede">Its leader is waiting with a sunburn and a notebook. The seal on the result is still unbroken.</p></div></div>`;
      more=`<div class="xp-acts"><button class="btn xp-btn-s" type="button" data-act="exp-report" data-t="1">Break the seal and hear the report</button></div>`;}
    else{const T=territory(),mi=T.byId[myId()],d=mi===undefined?0:xuDist(n,T,mi,SITES[si].c),p=clamp((now-e.t0)/Math.max(1,e.t1-e.t0),0,1),o=expOdds(e.m,e.dc,e.g,e.al),rv=xpRivalText(xpRivals(si,now),e.t1,now,false);
      st=`<div class="xp-st">${xpSealed('')}<div class="xp-st-t"><p class="eyebrow xp-eb-a">In the field</p><h2 class="xp-h" id="xp-exp-h">Bound for ${esc(xpThe(si))}</h2><p class="xp-lede">Back in <b data-live="exp" data-t="${e.t1}">${fmtDur(e.t1-now)}</b>, at ${fmtTime(e.t1)}. The die was cast when they left, and the seal breaks when they come home.</p></div></div>`;
      more=xpRouteSVG(n,e,now,d)+`<div class="xp-pills">${xpPill(`<span data-live="xphx" data-s="${e.t0}" data-d="${e.t1}" data-hx="${d}">${xpHexes(p,d)}</span>`)}${xpPill(o.find+'% to find it','rew')}${xpPill(`d20 ${e.m>=0?'+':'−'} ${Math.abs(e.m)} against ${e.dc}`)}${rv?xpPill(esc(rv.t),rv.warn?'warn':'rew'):''}</div>`;}}
  else{
    const near=plans.filter(x=>!/^Out of reach/.test(x.P.why||''));
    const lede=b?`Best odds nearby: ${esc(xpThe(b.si))}, ${b.P.d} ${b.P.d===1?'hex':'hexes'} away. <b>${b.o.find}% to find it</b>, back in ${fmtDur(b.P.mins*60000)}.`
      :near.some(x=>/^You need/.test(x.P.why))?'Every rumour within reach needs more supplies than the stockpile holds. Food and oil can be bought at the Bureau’s market.'
      :`No undiscovered site lies within reach. ${esc(navyReach(n))}`;
    st=`<div class="xp-st">${dieHTML(null,'')}<div class="xp-st-t"><p class="eyebrow xp-eb-a">At base camp</p><h2 class="xp-h" id="xp-exp-h">Your explorers are packed and ready</h2><p class="xp-lede">${lede}</p></div></div>`;
    more=`<div class="xp-acts">${b?xpSendTo(b):near.length?`<button class="btn ghost" type="button" data-act="gb-market">The Bureau’s market</button>`:''}<button class="btn ghost" type="button" data-act="go" data-v="map">Choose on the map</button></div>`;}
  return `<section class="xp-card xp-exp" aria-labelledby="xp-exp-h">${hd}${st}${more}${two?xpTeam2(n,now,b):''}${three?xpTeam2(n,now,b,3):''}${pl}</section>`;
}
/* the second team (t 2), or the third (t 3, tier III), in a line or two under the first */
function xpTeam2(n,now,b,t){
  t=t===3?3:2;const e=n[XP_TEAM_F[t]],nm=t===3?'third':'second';let txt,act='',bar='';
  if(e&&e.t1<=now){txt=`is back from ${esc(xpThe(e.s))}, with the seal unbroken.`;act=`<button class="btn xp-btn-s" type="button" data-act="exp-report" data-t="${t}">Hear its report</button>`;}
  else if(e){txt=`is bound for ${esc(xpThe(e.s))}, back in <b data-live="exp" data-t="${e.t1}">${fmtDur(e.t1-now)}</b>.`;bar=`<span class="bar exp-bar"><i data-live="expbar" data-s="${e.t0}" data-d="${e.t1}" style="width:${clamp((now-e.t0)/Math.max(1,e.t1-e.t0)*100,0,100).toFixed(1)}%"></i></span>`;}
  else if(expFree(n)===t){txt=b?`is at base camp. Best odds nearby: ${esc(xpThe(b.si))}, <b>${b.o.find}% to find it</b>.`:'is at base camp, with nowhere within reach to go.';act=b?xpSendTo(b):'';}
  else txt=`is at base camp, and sets out once the ${t===3?'other teams have':'first team has'} gone.`;
  return `<div class="xp-team"><p class="xp-t2-x"><b>The ${nm} team</b> ${txt}</p>${bar}${act?`<div class="xp-acts">${act}</div>`:''}</div>`;
}
/* the die's faces as a strip, coloured by outcome, with a pin on the face that came up */
function xpTrack(runs,cls,face,eff,lab){
  return `<div class="xp-track"><span class="xp-tk-pin" style="left:${((face-0.5)/20*100).toFixed(1)}%"><b>${eff}</b></span><div class="xp-tk-bar">${runs.map(([k,f])=>`<i class="${cls(k)}" style="flex-grow:${f}"></i>`).join('')}</div></div>
    <ul class="xp-lg">${runs.map(([k,f])=>`<li><i class="${cls(k)}"></i>${esc(lab(k))} ${f*5}%</li>`).join('')}</ul>`;
}
const XP_STAMP={lost:'Lost in the wilds',empty:'Empty-handed',traces:'Traces found',found:'Discovery',great:'Remarkable discovery',again:'Already found'};
function xpReportHTML(rep,rolling){
  if(!rep)return '';
  const si=rep.s,K=SITE_KINDS[SITES[si].k],nm=esc(siteName(si)),eff=rep.r+rep.m,won=rep.o==='found'||rep.o==='great',again=won&&!rep.first;
  const head=rolling?'Hearing the report':again?'Already discovered':{lost:'Lost in the wilds',traces:'Traces, but no discovery',found:'Discovery',great:'A remarkable discovery'}[rep.o];
  const tone=again?'again':rep.o,stamp=again?XP_STAMP.again:rep.o==='lost'?(rep.r===1?XP_STAMP.lost:XP_STAMP.empty):XP_STAMP[rep.o];
  const die=dieHTML(rolling?'…':rep.r,rolling?'rolling':rep.r===20?'crit-hi':rep.r===1?'crit-lo':'');
  if(rolling)return `<div class="xp-rep"><div class="xp-st">${die}<div class="xp-st-t"><p class="eyebrow xp-eb-s">${rep.team===3?'The third team’s report':rep.team===2?'The second team’s report':'The report'}</p><h2 class="xp-h" id="xp-exp-h">${head}</h2><p class="xp-lede">The expedition leader clears her throat…</p></div></div><div id="exp-result" aria-live="polite"></div></div>`;
  let body;
  if(rep.o==='lost')body=rep.r===1?'The expedition’s compass turned out to be a decorative brooch. The explorers came home thin, cross and three weeks late, and the nation is a little gloomier for it.':'The explorers searched for days and found mud, midges and each other. The nation is a little gloomier for it.';
  else if(rep.o==='traces')body=`They found signs of ${esc(K.d)}: a path, a sketch, a local who almost remembered. Your next expedition here rolls +2.`;
  else if(again)body=`Your explorers reached ${nm}, only to find it was discovered by ${esc(rep.by)} first. They signed the visitors’ book and bought a postcard. Tourism and culture rose slightly.`;
  else if(K.tribe)body=`Your explorers found ${esc(K.d)}${rep.o==='great'?', and were welcomed like long-lost cousins':''}, and they were the first to meet them. They call themselves ${nm}. A people keeps its own name, so that is the name on every map in ${esc(REGION)}, and the register lists your nation as the one that found them.`;
  else body=`Your explorers found ${esc(K.d)}${rep.o==='great'?', in astonishing condition':''}, and they were the first: the name is yours to give.`;
  const fx=rep.first&&won?xpFinds(SITES[si].k,rep.fk||(rep.o==='great'?1.5:1),rep.o==='great'?1.5:1).filter(f=>!f.r&&!f.land):[];
  const acts=`<div class="xp-acts">${rep.first&&won?`<button class="btn ghost" type="button" data-act="xp-card" data-s="${si}">Save the postcard</button>`:''}<button class="btn ghost" type="button" data-act="site-map" data-s="${si}">See it on the map</button><button class="btn ghost" type="button" data-act="xp-close">Close the report</button><span class="hint">Your explorers can set out again.</span></div>`;
  return `<div class="xp-rep xp-o-${tone}"><p class="xp-stamp" aria-hidden="true"><b>${esc(stamp)}</b><span>Society of Explorers</span></p>
    <div class="xp-st">${die}<div class="xp-st-t"><p class="eyebrow xp-eb-s">${rep.team===3?'The third team’s report':rep.team===2?'The second team’s report':'The report'}</p><h2 class="xp-h" id="xp-exp-h">${head}</h2><p class="xp-rl">Rolled ${rep.r}${rep.m?` ${rep.m>0?'+':'−'} ${Math.abs(rep.m)} = ${eff}`:''} against difficulty ${rep.dc}</p></div></div>
    <div id="exp-result" aria-live="polite">${xpTrack(expRuns(rep.m,rep.dc,rep.g,rep.al),k=>XP_OUT[k][1],rep.r,eff,k=>XP_OUT[k][0])}<p class="xp-rb">${body}</p>
    ${fx.length?`<div class="xp-pills">${fx.map(f=>xpPill(esc(f.t),f.neg?'warn':'rew')).join('')}</div>`:''}${rep.notes.length?`<ul class="exp-notes">${rep.notes.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}
    ${rep.first&&won&&!K.tribe?siteNameForm(si):''}${acts}</div></div>`;
}
function siteNameForm(si){
  const n=S.nation,K=SITE_KINDS[SITES[si].k],who=(n.ruler||'').split(/\s+/).pop()||n.name,sug=[siteDefault(si),K.dn.replace('{X}',who),K.dn.replace('{X}',n.name)].filter((v,i,a)=>v===cleanName(v)&&a.indexOf(v)===i);
  const val=S.siteEdit===si||S.expShow&&S.expShow.s===si?(S.siteName||siteName(si)):siteName(si);
  return `<form id="site-form" class="site-form xp-name" data-s="${si}" novalidate><label class="xp-name-l" for="site-name">Name your discovery</label><p class="hint">The name goes on every map in ${esc(REGION)}, and in the register.</p>
    <div class="name-row"><input class="input" id="site-name" data-bind="sitename" maxlength="${SITE_NAME_MAX}" value="${esc(val)}" autocomplete="off"><button class="btn" type="submit">Name it</button></div>
    <div class="row sugs"><span class="hint">Or:</span>${sug.map(v=>`<button type="button" class="linkish small" data-act="site-sug" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div></form>`;
}
/* a stable element id for an item in the list or the register: s12, f<key>, d12 */
const xpItemId=id=>'xp-i-'+String(id).replace(/[^A-Za-z0-9_-]/g,'-');
/* one rumour in the list: what it is, where, the odds, what it brings, the cost, and Send or why not */
function xpRumour(n,si,P,now){
  const st=SITES[si],lost=!!st.lost,busy=!expFree(n),lack=/^You need/.test(P.why||''),wx=wxSiteNote(si).replace(/^ · /,''),rv=P.why?null:xpRivalText(xpRivals(si,now),now+P.mins*60000,now,true),id='s'+si;
  /* the Map Room's tiers: a survey to send or standing, and, with every team out, a trip to plan (standing orders) */
  const mr=typeof mrRumourBits==='function'?mrRumourBits(n,si,P,now):'';
  const go=!P.why?`${mr}<button class="linkish small" type="button" data-act="site-map" data-s="${si}">Map</button><button class="btn" type="button" data-act="exp-send" data-s="${si}">Send</button>`
    :`${busy?'':xpPill(esc(/^Out of reach/.test(P.why)?`Out of reach: your explorers go ${expRange(n)} hexes`:P.why),'warn')}${mr}${lack?`<button class="linkish small" type="button" data-act="gb-market">Buy at the market</button>`:''}<button class="linkish small" type="button" data-act="site-map" data-s="${si}">Map</button>`;
  const cost=RES.filter(r=>P.cost[r]).map(r=>`<span>${resIco(r,'s')}${P.cost[r]} ${esc(resName(r))}</span>`).join('');
  return `<li class="xp-item${lost?' xp-lost':''}${S.xpSel===id?' is-sel':''}" id="${xpItemId(id)}" tabindex="-1">${xpGlyph(st.k,lost?'gold':'')}<div class="xp-ib">
    <div class="xp-it"><div class="xp-tt">${lost?`<p class="eyebrow xp-eb-g">${SITE_KINDS[st.k].ti?'Terra Incognita · charted by your Atlas Office':'Lost place · shown by your old maps'}</p>`:''}<h3>${esc(siteLabel(si))}</h3><p class="xp-meta">${esc(cap1(terrName(st.c).toLowerCase()))} on ${esc(landName(st.c))} · ${P.d} ${P.d===1?'hex':'hexes'} · back in ${xpDur(P.mins*60000)}${lost?` · difficulty ${P.dc}`:''}${P.owner?` · in ${esc(P.owner.n.name)}, which costs goodwill`:''}</p></div><div class="xp-go">${go}</div></div>
    ${xpOddsHTML(P.mod,P.dc,P.g,P.al)}
    <div class="xp-rw">${xpFinds(st.k).map(f=>xpPill(esc(f.t),f.neg?'warn':'rew')).join('')}${lost?xpPill('Its curio for the Museum','gold'):''}${xpPill(SITE_KINDS[st.k].tribe?'First contact':'You name it','seal')}${wx?xpPill(esc(cap1(wx)),'warn'):''}${rv?xpPill(esc(rv.t),rv.warn?'warn':'rew'):''}<span class="xp-cost">${cost}</span></div></div></li>`;
}
/* how the roll works: the modifiers that apply everywhere, the ones that depend on the site, and the full tables */
function xpRollCard(n,plans){
  const p=pol(n),gen=(plans.length?plans[0].P.parts:[]).filter(([l])=>!/over the site|foreign soil|long journey|earlier traces|mountain troops|the navy/.test(l));
  const pills=gen.map(([l,v])=>xpPill(esc(cap1(l))+' '+(v>=0?'+':'−')+Math.abs(v),'rew')).join('')
    +xpPill(p.mountainTroops?'Mountain troops: +3 in the hills and mountains':'Mountain troops would add 3 in the hills',p.mountainTroops?'rew':'')
    +xpPill(p.navalFleet?'The navy: +3 for islets, and 15 hexes more reach':'A navy would add 3 for islets, and 15 hexes of reach',p.navalFleet?'rew':'')
    +xpPill('Earlier traces: +2 each, up to +4')+xpPill('Another nation’s land: −2, and goodwill','warn')+xpPill('A long journey: −1 past 30 hexes','warn');
  const tbl=(rows,cap)=>`<div><p class="lbl-h">${cap}</p><ol class="odds exp-odds">${rows.map(([r,l])=>`<li><b>${esc(r)}</b><span>${esc(l)}</span></li>`).join('')}</ol></div>`;
  return `<section class="xp-roll xp-s-next" aria-labelledby="xp-roll-h"><div class="xp-roll-t"><p class="eyebrow" id="xp-roll-h">How the roll works</p>
    <p class="xp-lede">A d20 plus your modifiers, against the site’s difficulty. Level or up to 5 over is a discovery; 6 over or a natural 20 is remarkable, with half as much again and a land credit; 1 to 4 short leaves traces worth +2 next time; 5 or more short, or a natural 1, sends them home empty-handed. Fleeting parties roll too: arriving first adds 2, and the roll sets how much of the bonus they bring home.</p></div>
    <div class="xp-pills">${gen.length?'':xpPill('Science and education: +1 for each 20 and 25 points')}${pills}</div>
    <details class="xp-full"><summary>Full tables</summary><div class="xp-full-b">${tbl(EXP_TABLE.map(([r,l])=>[r,l]),'Expeditions')}${typeof FL_TABLE!=='undefined'?tbl(FL_TABLE,'Fleeting parties'):''}</div></details></section>`;
}
/* the register: how much of the region is found, your field guide of kinds, and every find under its name */
function xpRegister(n){
  const R=discoveries(),me=myId(),all=[...R.entries()].sort((a,b)=>b[1].t-a[1].t),own=si=>R.get(si).id===me&&(n.disc||[]).some(e=>e.s===si&&e.f);
  const mineOnly=S.xpReg==='mine',rows=mineOnly?all.filter(([si])=>R.get(si).id===me):all,cap=S.xpRegAll?rows.length:12;
  const kinds=Object.keys(SITE_KINDS).filter(k=>!SITE_KINDS[k].lost&&!SITE_KINDS[k].tribe).map(k=>({k,tot:SITES.filter(s=>s.k===k).length,fd:all.filter(([si])=>SITES[si].k===k).length,you:tallyOf(n,'site:'+k)>0})),you=kinds.filter(x=>x.you).length,KN=kinds.length;
  const seg=(v,l)=>`<button type="button" class="xp-seg" data-act="xp-reg" data-v="${v}" aria-pressed="${(v==='mine')===mineOnly}">${l}</button>`;
  const card=([si,r])=>{const st=SITES[si],o=own(si);return `<li class="xp-disc${o?' mine':''}${st.lost?' xp-lost':''}" id="${xpItemId('d'+si)}" tabindex="-1">${xpGlyph(st.k,st.lost?'gold':'found')}<div class="xp-db"><h3 class="xp-dn">${esc(siteName(si))}</h3><p class="xp-meta">${esc(SITE_KINDS[st.k].n)} · ${esc(terrName(st.c).toLowerCase())} on ${esc(landName(st.c))}</p><p class="xp-by">Discovered by ${nationLink(r.id,r.name,r.id===me)} · ${fmtDate(r.t)}</p>
      ${o&&S.siteEdit===si&&!SITE_KINDS[SITES[si].k].tribe?siteNameForm(si):`<div class="xp-dacts">${o?(SITE_KINDS[st.k].tribe?xpPill('First contact by you','seal'):xpPill('Named by you','seal')+`<button class="linkish small" type="button" data-act="site-rename" data-s="${si}">Rename</button>`)+`<button class="linkish small" type="button" data-act="xp-card" data-s="${si}">Postcard</button>`:''}<button class="linkish small" type="button" data-act="site-map" data-s="${si}">Map</button></div>`}</div></li>`;};
  return `<section class="xp-s xp-s-reg" aria-labelledby="xp-reg-h"><div class="xp-sh"><div><h2 class="h2" id="xp-reg-h">Register of discoveries</h2><p class="xp-sub">Every find in ${esc(REGION)}, under the name its finder gave it.</p></div><div class="xp-segs" role="group" aria-label="Show">${seg('all','Everyone’s')}${seg('mine','Yours')}</div></div>
    <div class="xp-prog"><div class="xp-prog-h"><p><b class="xp-big">${R.size}</b> of ${SITES.length} sites in ${esc(REGION)} found so far</p><p class="xp-ot">${(L=>L.length?`Lost places: ${L.filter(si=>R.has(si)).length} of ${L.length} found · `:'')(SITES.map((s,si)=>si).filter(si=>SITES[si].lost))}Your field guide: ${you} of ${KN} kinds${you<5?' · 5 kinds earn Field Guide':you<KN?` · all ${KN} earn Every Kind of Wonder`:' · every kind found'}</p></div>
      <span class="xp-pbar"><i style="width:${(SITES.length?R.size/SITES.length*100:0).toFixed(1)}%"></i></span>
      <ul class="xp-kinds">${kinds.map(x=>`<li class="xp-kind${x.you?' on':''}"${x.you?' title="You have found one"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${XP_IC[x.k]}"/></svg><span class="xp-kn">${esc(SITE_KINDS[x.k].n)}</span><span class="xp-kc">${x.tot?`${x.fd} of ${x.tot} found`:'none here'}</span></li>`).join('')}</ul></div>
    ${rows.length?`<ul class="xp-reg">${rows.slice(0,cap).map(card).join('')}</ul>${rows.length>cap?`<button type="button" class="btn ghost xp-more" data-act="xp-regall">Show all ${rows.length}</button>`:''}`:`<p class="muted">${mineOnly?'You have not discovered anything first yet.':'Nothing has been discovered yet. Be the first.'}</p>`}</section>`;
}
/* the logbook: every expedition and fleeting party, newest first */
function xpLogbook(n,now){
  const rows=(n.disc||[]).slice(0,30).map(e=>{const won=e.o==='found'||e.o==='great',ag=won&&!e.f;
    return {t:e.t,o:ag?'Already discovered':{lost:'Empty-handed',traces:'Traces',found:'Discovery',great:'Remarkable discovery'}[e.o],c:ag?'again':e.o,txt:siteLabel(e.s)+(e.f?', first to find it':e.o==='traces'?': the next expedition there rolls +2':'')};});
  if(typeof flLogRows==='function')rows.push(...flLogRows(n,now));
  rows.sort((a,b)=>b.t-a.t);
  return `<section class="xp-s xp-s-log xp-log" aria-labelledby="xp-log-h"><h2 class="h2" id="xp-log-h">Your logbook</h2>${rows.length?`<ol class="xp-lb">${rows.slice(0,12).map(r=>`<li><span class="xp-lt">${esc(rel(r.t))}</span><span class="xp-lo xp-o-${r.c}">${esc(r.o)}</span><span class="xp-lx">${esc(r.txt)}</span></li>`).join('')}</ol>`:'<p class="muted">Nothing yet. Every expedition, fleeting party and salvage ship you send is logged here.</p>'}</section>`;
}
function exploreView(now){
  const n=S.nation;
  const head=`<header class="vh"><p class="eyebrow">Society of Explorers</p><h1>Expeditions</h1><p>Send explorers into the empty corners of ${REGION}: waterfalls, ruins, wrecks and stranger things. Get there first and you name what you find, on every player’s map.</p></header>${mapTabs('explore')}`;
  if(cellOf(n.loc)<0)return head+`<div class="empty"><p class="empty-h">Settle first</p><p>Choose where ${esc(n.name)} lies on the map, then your explorers can set out.</p></div>`;
  const R=discoveries(),rg=expRange(n),t=typeof flNow==='function'?flNow():now,tab=['next','reg','log'].includes(S.xpTab)?S.xpTab:'next',F=['all','rum','lost','fl','ds'].includes(S.xpF)?S.xpF:'all';
  /* the ten nearest rumours, and every lost place your old maps show */
  const all=SITES.map((s,si)=>si).filter(si=>!R.has(si)&&xpSeen(si,n)).map(si=>({si,P:expPlan(n,si)})).filter(x=>x.P.d<=rg+15).sort((a,b)=>a.P.d-b.P.d);
  const plans=all.filter(x=>SITES[x.si].lost).concat(all.filter(x=>!SITES[x.si].lost).slice(0,10)).sort((a,b)=>a.P.d-b.P.d),nLost=plans.filter(x=>SITES[x.si].lost).length;
  const T=territory(),mi=T.byId[myId()],D=mi===undefined?null:flDist(T,mi),hid=D?SITES.map((s,si)=>si).filter(si=>SITES[si].lost&&!R.has(si)&&!xpSeen(si,n)&&SITE_KINDS[SITES[si].k].lv<=(xuLine(n,'maps')==='lost'?10:5)&&D[SITES[si].c]>=0&&D[SITES[si].c]<=rg+15):[];
  const party=flPartyCard(n,t),fl=flDestList(n,t),ship=dsShipCard(n,t),ds=dsDestList(n,t);
  const rum=plans.filter(x=>(!S.xpNear||!/^Out of reach/.test(x.P.why||''))&&(F!=='lost'||SITES[x.si].lost)),rumShown=S.xpMore?rum:rum.slice(0,6);
  const seg=(v,l)=>`<button type="button" class="xp-seg" data-act="xp-f" data-v="${v}" aria-pressed="${F===v}">${l}</button>`;
  let list='';
  if(F!=='fl'&&F!=='ds'){list+=!expFree(n)&&rum.length?`<li class="xp-note">${xpTeamOpen(n)?'Both your teams are out. The rumours open up again when one is home.':'Your expedition is out. The rumours open up again when it is home.'}</li>`:'';
    list+=rumShown.map(x=>xpRumour(n,x.si,x.P,now)).join('')||`<li class="xp-note">No undiscovered site lies within reach. ${esc(navyReach(n))}</li>`;
    if(rum.length>rumShown.length)list+=`<li class="xp-li-more"><button type="button" class="btn ghost" data-act="xp-more">Show ${rum.length-rumShown.length} more ${rum.length-rumShown.length===1?'rumour':'rumours'}</button></li>`;
    if(hid.length)list+=xpLostTeaser(n,hid);}
  if(F!=='rum'&&F!=='lost'&&F!=='ds'){list+=flSoonHTML(n,t)+fl.near.join('');
    if(!fl.count)list+='<li class="xp-note">Nothing fleeting is about just now. Something new turns up every few hours.</li>';
    else if(!S.xpNear&&fl.far.length)list+=S.xpFar?fl.far.join('')+`<li class="xp-li-more"><button type="button" class="btn ghost" data-act="xp-far">Hide the fleeting finds out of reach</button></li>`:`<li class="xp-li-more"><button type="button" class="btn ghost" data-act="xp-far">Show ${fl.far.length} more fleeting ${fl.far.length===1?'find':'finds'} out of reach</button></li>`;
    else if(!fl.near.length)list+='<li class="xp-note">No fleeting find is within reach just now.</li>';}
  if(F==='all'||F==='ds')list+=dsListHTML(n,t,ds,F);
  const dest=`<section class="xp-s xp-s-next" aria-labelledby="xp-dest-h"><div class="xp-sh"><div><h2 class="h2" id="xp-dest-h">Where to next</h2><p class="xp-sub">Rumours wait until somebody finds them. Fleeting finds, on land and out at sea, are gone within hours.</p></div>
    <div class="xp-segs" role="group" aria-label="Show">${seg('all',`All ${plans.length+fl.count+ds.count}`)}${seg('rum',`Rumours ${plans.length}`)}${nLost||F==='lost'?seg('lost',`Lost places ${nLost}`):''}${seg('fl',`Fleeting ${fl.count}`)}${seg('ds',`Deep sea ${ds.count}`)}<button type="button" class="xp-seg" data-act="xp-near" aria-pressed="${!!S.xpNear}">In reach only</button></div></div>
    <div class="xp-dest"><div class="xp-side">${xpOutfitters(n,now)}${xpRivalCharts(n,now)}${xpMapFig(n)}</div><ul class="xp-list">${list}</ul></div></section>`;
  const tabs=`<div class="xp-tabs" role="group" aria-label="Show">${[['next','Where to next'],['reg','Register'],['log','Logbook']].map(([v,l])=>`<button type="button" class="xp-tab" data-act="xp-tab" data-v="${v}" aria-pressed="${tab===v}">${l}</button>`).join('')}</div>`;
  return head+`<div class="xp" data-tab="${tab}"><div class="xp-top">${xpExpCard(n,now,plans,[party.line,ship.line].filter(Boolean).join('<br>'))}${party.html}${ship.html}</div>${c3Strip(n,now)}${tabs}${dest}${xpRollCard(n,plans)}${xpRegister(n)}${xpLogbook(n,t)}</div>`;
}
/* the small map beside the list: the land around you, your reach and every marker (drawn by the mini map's layer) */
function xpMapFig(n){
  return `<figure class="xp-mapc"><div class="map-wrap map-mini xp-map"><canvas class="map-cv" data-map="mini" data-id="${esc(myId())}" data-xp="1" data-hover="-1" role="img" aria-label="Map of the land around ${esc(n.name)}, with rumours, discoveries, fleeting finds on land and at sea, and your reach. Select a marker to find it in the list."></canvas></div>
    <figcaption class="xp-legend"><span><svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.8" class="xp-lg-r"/></svg>Rumour, by kind</span><span><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1l1.8 3.8 4.1.6-3 2.9.7 4.1L7 10.4l-3.6 2 .7-4.1-3-2.9 4.1-.6z" class="xp-lg-s"/></svg>Discovered</span><span><svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.4" class="xp-lg-f"/></svg>Fleeting find, the ring is its time</span><span><svg viewBox="0 0 22 14" aria-hidden="true"><path d="M1 7h20" class="xp-lg-e"/></svg>Expedition reach</span><span><svg viewBox="0 0 22 14" aria-hidden="true"><path d="M1 7h20" class="xp-lg-p"/></svg>Party reach</span>${dsXpLegend(n)}${xuLv(n,'maps')?'<span><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1.5L12.5 7 7 12.5 1.5 7z" class="xp-lg-l"/></svg>Lost place</span>':''}</figcaption></figure>`;
}
/* lost places within reach that your maps do not show yet: how many, and the block at the outfitters that shows the next kind */
function xpLostTeaser(n,hid){
  const L=xuLv(n,'maps'),kinds=[...new Set(hid.map(si=>SITES[si].k))].sort((a,b)=>SITE_KINDS[a].lv-SITE_KINDS[b].lv),q=L<5?XU.maps.req[L]:null,next=L<5?LOST_KINDS[LOST_ORDER[L]]:null,b2=L>=5&&xuLine(n,'maps')==='lost'?xb(n,'maps','lost'):-1,next2=b2>=0&&b2<5?LOST2_KINDS[LOST2_ORDER[b2]]:null;
  return `<li class="xp-item xp-tease"><span class="xp-glyph none" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${XU.maps.ic}"/></svg></span><div class="xp-ib"><h3>${hid.length===1?'A lost place lies':hid.length+' lost places lie'} within your reach</h3>
    <p class="xp-meta">Your maps do not show ${hid.length===1?'it':'them'} yet: ${esc(list(kinds.map(k=>SITE_KINDS[k].n.toLowerCase())))}.${next?` Old maps ${XU_COL[L]} would show ${esc(sitePl(next.n))}, and needs ${esc(xuReqText(q))}.`:next2?` The Lost Atlas’s ${XU_COL[b2]} II block would show ${esc(xuPl(LOST2_ORDER[b2]))}.`:''}</p>
    <div class="xp-rw"><button type="button" class="linkish small" data-act="xp-outfit">The outfitters</button><button type="button" class="linkish small" data-act="go" data-v="cities">Your cities</button></div></div></li>`;
}
/* the postcard of a find: a picture to keep, with the name its finder gave it */
async function xpPostcard(si){
  const st=SITES[si],R=discoveries().get(si);if(!st||!R)return;const K=SITE_KINDS[st.k],W=1200,H=800,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');if(!g)return;
  try{await Promise.all(['600 64px "Bodoni Moda"','500 20px "IBM Plex Mono"','400 24px "Public Sans"'].map(f=>document.fonts.load(f)));}catch(e){}
  const P={paper:'#f3eee0',card:'#e7e3cf',ink:'#1d2a29',ink2:'#4f625e',rule:'#c4bb9f',acc:'#1d6a5c',st:'#6a3db3'},disp='"Bodoni Moda",Georgia,serif',mono='"IBM Plex Mono",monospace',body='"Public Sans",sans-serif';
  g.fillStyle=P.paper;g.fillRect(0,0,W,H);g.strokeStyle=P.rule;g.lineWidth=3;g.strokeRect(26,26,W-52,H-52);g.lineWidth=1;g.strokeRect(38,38,W-76,H-76);
  g.save();g.translate(240,400);g.beginPath();g.arc(0,0,150,0,Math.PI*2);g.fillStyle=P.card;g.fill();g.lineWidth=3;g.strokeStyle=P.acc;g.stroke();g.scale(8.5,8.5);g.translate(-12,-12);g.lineWidth=1.4;g.lineCap='round';g.lineJoin='round';g.strokeStyle=P.acc;g.stroke(xpPath(st.k));g.restore();
  g.textAlign='left';g.fillStyle=P.ink2;g.font=`500 20px ${mono}`;g.fillText(('Greetings from '+REGION).toUpperCase(),450,150);
  const name=siteName(si),words=name.split(/\s+/),lines=[];let cur='';g.font=`600 64px ${disp}`;for(const w of words){const tt=cur?cur+' '+w:w;if(g.measureText(tt).width>560&&cur){lines.push(cur);cur=w;}else cur=tt;}if(cur)lines.push(cur);
  g.fillStyle=P.ink;lines.slice(0,3).forEach((l,i)=>g.fillText(l,450,240+i*72));let y=240+Math.min(3,lines.length)*72;
  g.font=`400 24px ${body}`;g.fillStyle=P.ink2;g.fillText(`${K.n} · ${terrName(st.c).toLowerCase()} on ${landName(st.c)}`,450,y);y+=40;
  g.fillText(cap1(K.d)+'.',450,y,640);y+=70;
  g.strokeStyle=P.rule;g.lineWidth=1.5;for(let i=0;i<3;i++){g.beginPath();g.moveTo(450,y+i*48);g.lineTo(1080,y+i*48);g.stroke();}
  g.fillStyle=P.ink;g.font=`500 22px ${body}`;g.fillText(`Discovered by ${R.name}`,450,y-12);g.fillStyle=P.ink2;g.fillText(fmtDate(R.t),450,y+36);
  g.save();g.translate(W-200,70);g.setLineDash([6,5]);g.strokeStyle=P.st;g.lineWidth=2;g.strokeRect(0,0,130,160);g.setLineDash([]);g.translate(65,62);g.scale(2.4,2.4);g.translate(-12,-12);g.lineWidth=1.4;g.strokeStyle=P.st;g.stroke(xpPath(st.k));g.restore();
  g.fillStyle=P.st;g.font=`600 12px ${mono}`;g.textAlign='center';g.fillText('SOCIETY OF',W-135,200);g.fillText('EXPLORERS',W-135,216);
  g.save();g.translate(W-270,215);g.rotate(-0.2);g.strokeStyle=P.st;g.globalAlpha=0.7;g.lineWidth=2.5;g.beginPath();g.arc(0,0,58,0,Math.PI*2);g.stroke();g.beginPath();g.arc(0,0,46,0,Math.PI*2);g.stroke();g.fillStyle=P.st;g.font=`600 13px ${mono}`;g.fillText(fmtDate(R.t).toUpperCase(),0,5);g.restore();
  g.textAlign='left';g.fillStyle=P.ink2;g.font=`500 16px ${mono}`;g.fillText('EDICTUM · edictumgame.com',70,H-70);
  cv.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='postcard-'+shopSlug(name)+'.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);},'image/png');
}
function sitePanel(si){
  const n=S.nation,st=SITES[si],K=SITE_KINDS[st.k],R=discoveries().get(si),P=expPlan(n,si);
  return `<p class="eyebrow">${R?'Discovery':'Rumour'}</p><h2 class="mp-h">${esc(siteLabel(si))}</h2><p class="muted">${esc(cap1(K.d))}${R?`. Discovered by ${esc(R.name)} on ${fmtDate(R.t)}.`:'. Nobody has found it yet.'}</p>
    <dl class="mp-dl"><div><dt>Where</dt><dd>${esc(terrName(st.c))} on ${esc(landName(st.c))}</dd></div>${P.owner?`<div><dt>Held by</dt><dd>${esc(P.owner.n.name)}</dd></div>`:''}${P.d!=null?`<div><dt>Distance</dt><dd>${P.d} ${P.d===1?'hex':'hexes'}</dd></div><div><dt>Chance</dt><dd>${expOdds(P.mod,P.dc,P.g,P.al).find}% to find it <span class="hint">(d20 ${P.mod>=0?'+':'−'} ${Math.abs(P.mod)} against ${P.dc})</span></dd></div>${R?'':`<div><dt>Finds</dt><dd>${esc(list(xpFinds(st.k).map(f=>f.t)))}</dd></div>`}<div><dt>Cost</dt><dd>${esc(costText(P.cost))}</dd></div><div><dt>Journey</dt><dd>${fmtDur(P.mins*60000)}</dd></div>`:''}</dl>
    ${!R&&!P.why?(r=>r?`<p class="hint" style="margin-top:10px">${esc(r.t)}.</p>`:'')(xpRivalText(xpRivals(si,Date.now()),Date.now()+P.mins*60000,Date.now(),true)):''}
    ${P.why?`<p class="hint" style="margin-top:10px">${esc(P.why)}</p>`:xphHint(expHold(n,si,P).length)}
    <div class="row" style="margin-top:14px">${P.why?'':`<button class="btn" data-act="exp-send" data-s="${si}">${R?'Send an expedition anyway':'Send an expedition'}</button>`}<button class="btn ghost" data-act="go" data-v="explore">Expeditions</button>${P.owner&&!P.owner.me?`<button class="btn ghost" data-act="map-select" data-id="${esc(P.owner.id)}">${esc(P.owner.n.name)}</button>`:''}<button class="btn ghost" data-act="map-desel">Close</button></div>`;
}
/* known: only the sites already found (a poster's sheet leaves the question marks out) */
function drawSites(g,scr,off,col,s,boxes,kind,known){
  if(kind==='found'||kind==='mini')return;const z=s*HEX_W;if(z<5)return;
  const R=discoveries(),at=kind==='atlas'?S.atlasT:null;
  g.textAlign='center';g.textBaseline='middle';
  SITES.forEach((st,si)=>{
    const [px,py]=scr(st.c);if(off(px,py))return;const d=R.get(si),found=d&&(at==null||d.t<=at);
    if(!found&&at!=null)return;
    if(!found&&st.lost){if(!known&&xpSeen(si,null,R))xpDiamond(g,px,py,z>=11?9:6.5,col,st.k,z>=11);return;}
    if(st.tribe&&!tribeOpen(st.c))return;
    if(found&&st.tribe){tribeMark(g,px,py,z,col,st.k);if(z>=11){const nm=siteName(si);g.font='600 11px '+MAP_FONT;const tw=mapTW(g,nm),b={x:px-tw/2-3,y:py+9,w:tw+6,h:14};if(!boxes.some(q=>q.x<b.x+b.w&&b.x<q.x+q.w&&q.y<b.y+b.h&&b.y<q.y+q.h)){boxes.push(b);mfxLabel(g,nm,px,py+16,col,3);}}return;}
    if(found){g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?2.6:6;g.lineTo(px+Math.cos(a)*r,py+Math.sin(a)*r);}g.closePath();g.fillStyle=col.stamp;g.fill();g.lineWidth=1.4;g.strokeStyle=col.sheet;g.stroke();
      if(z>=11){const nm=siteName(si);g.font='600 11px '+MAP_FONT;const tw=mapTW(g,nm),b={x:px-tw/2-3,y:py+7,w:tw+6,h:14};if(!boxes.some(q=>q.x<b.x+b.w&&b.x<q.x+q.w&&q.y<b.y+b.h&&b.y<q.y+q.h)){boxes.push(b);mfxLabel(g,nm,px,py+14,col,3);}}}
    else if(!known){const big=z>=11;g.beginPath();g.arc(px,py,big?9:6.6,0,Math.PI*2);g.fillStyle=col.sheet;g.fill();g.lineWidth=1.4;g.strokeStyle=col.ink;g.stroke();
      /* close up, the rumour shows its kind (a waterfall, a wreck…); further out a question mark */
      if(big){g.save();g.translate(px,py);g.scale(0.5,0.5);g.translate(-12,-12);g.lineWidth=2.8;g.lineCap='round';g.lineJoin='round';g.strokeStyle=col.ink;g.stroke(xpPath(st.k));g.restore();}
      else{g.font='700 9.5px '+MAP_FONT;g.fillStyle=col.ink;g.fillText('?',px,py+0.5);}}
  });
  g.textBaseline='alphabetic';
}


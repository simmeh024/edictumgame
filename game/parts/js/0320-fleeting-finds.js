/* ───────── fleeting finds: temporary sites that keep the map changing (Round 11, J) ───────── */
/* Every region has fleeting sites appearing and vanishing all the time. They come from eight lanes per
   region, each cut into frames of 72 hours and each frame cut, from the region id, the lane and the frame
   alone, into stretches of 4 to 72 hours. Lanes 0 to 3 always carry a site; lanes 4 to 7 alternate sites
   and quiet spells, so 4 to 8 are about at once and something new turns up every few hours. A stretch
   chosen as seasonal ends with its season and draws a kind of that season; a storm over the coast in
   the hours before a stretch begins may wash a ship ashore. Each lane owns its own points of a lattice
   five hexes apart, and a site stands on its point or a neighbour, so two sites alive together are
   always at least three hexes apart. Every viewer works out the same sites at the same places and times.
   Parties are kept in each player's own record (n.fl) as {k: site key, s: sent, a: arrives, r: roll,
   m: modifier}; every viewer sorts all the region's parties by arrival (ties by nation id), and the
   first five to arrive before the site vanishes claim it. Bonuses are worked out from those claims and
   the time, and fade to nothing; nothing about them is stored. */
const FL_H=3600e3,FL_LANES=8,FL_ALWAYS=4,FL_FRAME=72*FL_H,FL_MIN=4*FL_H,FL_MAX=72*FL_H,FL_PLACES=5,FL_SPACE=5,FL_SEA_P=0.34,
  FL_CD=30*60000,FL_KEEP=7*DAY,FL_N=24,FL_KEY_RE=/^[a-z0-9-]{2,24}:\d{1,2}:\d{1,8}:\d{1,2}$/,FL_SEAS=['spring','summer','autumn','winter'];
/* lanes 0 to 7 are the land's; from 8 on, the deep sea's (dsFrame, dsSite: "deep-sea finds" below), as many as the
   region's sea near land holds */
let flClock=null;
function flNow(){return flClock!=null?flClock:Date.now();}
/* land helpers for the kinds: BIOME 1 farmland, 2 forest, 3 marsh, 4 steppe, 5 hills, 6 mountains, 7 reclaimed */
const flCo=c=>MAP.coast[c]===0,flFarm=c=>BIOME[c]===1||BIOME[c]===7,flFor=c=>BIOME[c]===2,flMar=c=>BIOME[c]===3,flAri=c=>BIOME[c]===4,flHigh=c=>MAP.T[c]>=3,flFlat=c=>MAP.T[c]===2;
const flCold=(c,x,lim)=>{try{return seaTemp(c,x.p)<lim;}catch(e){return false;}};
function flRiver(c){if(typeof RIVERS!=='function')return null;const R=RIVERS(true);if(!R||!R.at)return null;const id=R.at.get(c);return id!==undefined&&R.list[id]&&R.list[id].cls>=2;}
/* the kinds: n name, a with its article, d what it is, sea the season (0 spring … 3 winter) or none, co coastal (the navy
   helps), w how often, wx weather that brings it, f where it may stand, fx the bonuses [stat, start, 'h' halving every
   N hours (gone after four halvings) or 'l' a straight line to nothing over N hours], ok what the party brought home,
   h the Dispatch headline, nw how newsworthy */
const FL_KINDS={
  wreck:{n:'Shipwreck',a:'a shipwreck',d:'a merchant ship thrown up on the shore, cargo and all',co:1,w:0.6,wx:['storm','blizzard'],f:c=>flCo(c),fx:[['goods',5,'h',12],['timber',4,'l',36]],ok:'They came home with bolts of damp silk, a ship’s bell and forty crates labelled “miscellaneous”.',h:'Ship washed ashore {P}',nw:7},
  meteor:{n:'Meteorite fall',a:'a meteorite fall',d:'a meteorite, still warm, in a crater it made itself',w:2,f:c=>flFarm(c)||flAri(c)||MAP.T[c]===3,fx:[['sci',5,'h',18],['iron',3,'l',48],['rp',3,'h',18]],ok:'The meteorite was cut into samples, labelled, and argued over by three universities.',h:'Meteorite falls {P}',nw:7},
  herd:{n:'Wandering herd',a:'a wandering herd',d:'a great herd of wild horses on the move',w:2,f:c=>flFlat(c)&&(flFarm(c)||flAri(c)),fx:[['army',0.08,'l',48],['food',3,'h',12]],ok:'Several hundred horses were persuaded to join the cavalry, and several dozen to pull ploughs.',h:'Wild herd thunders across {P}',nw:4},
  gold:{n:'Gold rush creek',a:'a gold rush creek',d:'a creek glinting with gold, and the first prospectors already arguing',w:1.6,f:c=>flHigh(c),fx:[['goods',4,'h',24],['prosper',0.04,'l',48]],ok:'They panned the creek dry and came back with nuggets, blisters and a song nobody wants to hear again.',h:'Gold found in a creek {P}',nw:7},
  circus:{n:'Travelling circus',a:'a travelling circus',d:'a travelling circus, with a lion of uncertain temperament',w:2,f:c=>flFlat(c)&&flFarm(c),fx:[['happy',4,'l',36]],ok:'The ringmaster agreed to tour your provinces for a fortnight. The lion has agreed to nothing.',h:'Circus pitches its tent {P}',nw:5},
  slide:{n:'Ruins bared by a landslide',a:'ruins bared by a landslide',d:'a hillside that slipped away overnight to show a buried temple',w:1.6,f:c=>flHigh(c),fx:[['culture',4,'h',24],['tour',2,'l',48]],ok:'The archaeologists catalogued every stone, then argued for a week about which way up the temple goes.',h:'Landslide uncovers a lost temple {P}',nw:6},
  whale:{n:'Stranded whale',a:'a stranded whale',d:'a whale the size of a ministry, beached and blinking',co:1,w:1.4,f:c=>flCo(c),fx:[['tour',3,'h',12],['happy',2,'l',24]],ok:'They refloated the whale at high tide. It waved, or did something very like it, and the nation has talked of little else.',h:'Whale beaches {P}',nw:8},
  comet:{n:'Comet-watching spot',a:'a comet-watching spot',d:'a hilltop with the best view of a passing comet',w:1.6,f:c=>flHigh(c)||flAri(c),fx:[['tour',4,'l',48],['sci',2,'h',12]],ok:'They set up telescopes, sold postcards of the comet, and sold more postcards of the telescopes.',h:'Crowds gather to watch a comet {P}',nw:5},
  caravan:{n:'Lost caravan',a:'a lost caravan',d:'a merchant caravan that took a wrong turn three weeks ago',w:1.4,f:c=>flAri(c),fx:[['goods',4,'l',36],['culture',1,'l',36]],ok:'The merchants were so grateful for directions that they paid in carpets, spices and an unusually large teapot.',h:'Lost caravan found {P}',nw:4},
  library:{n:'Hermit’s library',a:'a hermit’s library',d:'a hermit who has decided, after forty years, to lend out his books',w:1.4,f:c=>flHigh(c)||flFor(c),fx:[['culture',4,'l',72],['sci',2,'h',24]],ok:'The hermit lent them every book he had, on condition that each comes back by the year 3000.',h:'Hermit opens his library {P}',nw:4},
  truffle:{n:'Bumper truffle patch',a:'a bumper truffle patch',d:'a patch of forest floor heaving with truffles',w:1.4,f:c=>flFor(c),fx:[['food',4,'h',12],['happy',1,'l',24]],ok:'The truffle pig found eleven kilos, ate two, and was given a medal for the other nine.',h:'Truffle bonanza {P}',nw:3},
  cache:{n:'Smugglers’ cache',a:'a smugglers’ cache',d:'a cave of crates whose owners left in a hurry',co:1,w:1.4,f:c=>flCo(c)||flMar(c),fx:[['goods',3,'l',48],['oil',2,'l',48]],ok:'Inside: brandy, lace, two barrels of lamp oil and a letter of complaint addressed to the customs office.',h:'Smugglers’ cache discovered {P}',nw:4},
  seep:{n:'Fresh oil seep',a:'a fresh oil seep',d:'black oil bubbling up where yesterday there was a meadow',w:1.2,f:c=>flAri(c)||flMar(c),fx:[['oil',5,'h',18]],ok:'They capped the seep with a bucket and a very determined engineer.',h:'Oil bubbles up {P}',nw:4},
  fossil:{n:'Fossil bed',a:'a fossil bed',d:'a bank crowded with fossils, freshly washed out',w:1.4,f:c=>MAP.T[c]===3||flAri(c),fx:[['sci',3,'l',48],['tour',2,'h',12]],ok:'They brought back a nearly complete sea monster and a nearly complete argument about what it ate.',h:'Fossil bed exposed {P}',nw:4},
  timber:{n:'Storm-felled forest',a:'a storm-felled forest',d:'a stand of great trees laid flat by the storm',w:0,wx:['storm','blizzard'],f:c=>flFor(c),fx:[['timber',6,'h',12]],ok:'Every trunk was hauled to the sawmills, and every sawmill declared a holiday.',h:'Storm lays a forest flat {P}',nw:4},
  balloon:{n:'Downed balloon race',a:'a downed balloon race',d:'a hot-air balloon race that came down in a field, baskets and all',w:1.4,f:c=>flFlat(c)&&(flFarm(c)||flMar(c)),fx:[['happy',2,'l',24],['tour',2,'l',24]],ok:'They untangled eleven balloons and a referee, and were invited to the prize-giving.',h:'Balloon race lands {P}, mostly on purpose',nw:5},
  geyser:{n:'Newly woken geyser',a:'a newly woken geyser',d:'a geyser that has started erupting on the hour, every hour',w:1.4,f:c=>flHigh(c),fx:[['tour',4,'h',24]],ok:'The geyser now has a timetable, a souvenir stall and a small, damp fan club.',h:'Geyser wakes {P}',nw:5},
  film:{n:'Stranded film crew',a:'a stranded film crew',d:'a film crew whose director wandered off in search of the light',w:1.4,f:c=>flAri(c)||flFor(c)||MAP.T[c]===3,fx:[['culture',3,'l',36],['happy',1,'l',36]],ok:'They found the director, the light, and a starring role for the nation’s second-best mountain.',h:'Film crew stranded {P}',nw:4},
  /* winter */
  icefish:{n:'Ice-fishing derby',a:'an ice-fishing derby',d:'a frozen shore dotted with huts, holes and hopeful anglers',sea:3,co:1,fs:c=>flCo(c),f:(c,x)=>flCo(c)&&flCold(c,x,1),fx:[['food',4,'l',24],['happy',2,'l',24]],ok:'Your team landed a pike the length of a canoe, and a cold that lasted a week.',h:'Ice-fishing derby on the frozen shore {P}',nw:5},
  aurora:{n:'Aurora night',a:'an aurora night',d:'a clear, cold sky where the northern lights are dancing',sea:3,fs:c=>MAP.T[c]<4,f:(c,x)=>MAP.T[c]<4&&flCold(c,x,3),fx:[['happy',3,'h',12],['tour',3,'l',36]],ok:'The sky put on green and violet for three hours, and the nation forgot to complain about anything.',h:'Northern lights blaze {P}',nw:6},
  snowvil:{n:'Snowed-in village',a:'a snowed-in village',d:'a hill village buried to the chimneys',sea:3,fs:c=>flHigh(c),f:(c,x)=>flHigh(c)&&flCold(c,x,2),fx:[['growth',0.06,'l',48],['culture',1,'l',48]],ok:'They dug the village out. The villagers were so grateful that half of them moved somewhere warmer: yours.',h:'Village snowed in {P}',nw:5},
  frostfair:{n:'Frost fair',a:'a frost fair',d:'a fair on the frozen water, with skating, chestnuts and a printing press',sea:3,fs:c=>flCo(c)||flFarm(c),f:(c,x)=>(flCo(c)||flFarm(c))&&flCold(c,x,0),fx:[['happy',3,'l',24],['goods',2,'l',24]],ok:'They skated, ate roast chestnuts, and had their names printed on a souvenir card by a man with a press on the ice.',h:'Frost fair on the ice {P}',nw:6},
  /* spring */
  blossom:{n:'Blossom festival',a:'a blossom festival',d:'orchards in full blossom and a festival underneath them',sea:0,f:c=>flFarm(c)||flFor(c),fx:[['growth',0.1,'l',48],['happy',2,'h',12]],ok:'They danced under the blossom, wrote some poems, and came home suspiciously romantic.',h:'Blossom festival {P}',nw:6},
  salmon:{n:'Salmon run',a:'a salmon run',d:'salmon leaping upriver in their thousands',sea:0,f:c=>{const r=flRiver(c);return r===null?flCo(c)&&!flHigh(c):r;},fx:[['food',6,'h',12]],ok:'The salmon were leaping so high that some of them landed directly in the baskets.',h:'Salmon run {P}',nw:5},
  birds:{n:'Migrating birds',a:'a flock of migrating birds',d:'a marsh loud with birds resting on their way north',sea:0,f:c=>flMar(c)||flCo(c),fx:[['tour',3,'l',36],['sci',1,'l',36]],ok:'The birdwatchers counted forty thousand birds and one deeply confused penguin.',h:'Migrating birds land {P}',nw:4},
  lambing:{n:'Lambing season',a:'a lambing season',d:'hillside farms overrun with new lambs',sea:0,f:c=>flFarm(c)||MAP.T[c]===3,fx:[['food',3,'h',18],['growth',0.04,'l',36]],ok:'They helped with the lambing, named every lamb after a minister, and came home smelling of it.',h:'Lambs everywhere {P}',nw:4},
  /* summer */
  regatta:{n:'Summer regatta',a:'a summer regatta',d:'a bay full of sails, flags and loud opinions about the wind',sea:1,co:1,f:c=>flCo(c)&&!flHigh(c),fx:[['happy',3,'l',36],['tour',2,'h',18]],ok:'Your crew finished a creditable fourth, then won the sandcastle contest outright.',h:'Regatta sets sail {P}',nw:6},
  oasis:{n:'Heatwave oasis',a:'a heatwave oasis',d:'a spring of cold water in the baking heat, with shade',sea:1,f:c=>flAri(c),fx:[['happy',3,'h',12],['food',2,'l',24]],ok:'They found shade, cold water, and a man selling ice creams at very reasonable prices.',h:'Oasis blooms in the heat {P}',nw:4},
  midsummer:{n:'Midsummer fair',a:'a midsummer fair',d:'a midsummer fair with a maypole, a band and a tug of war',sea:1,f:c=>flFlat(c)&&flFarm(c),fx:[['happy',4,'l',36],['goods',2,'l',36]],ok:'They won the tug of war, lost the pie contest, and bought a goat by accident.',h:'Midsummer fair {P}',nw:6},
  strawberry:{n:'Strawberry glut',a:'a strawberry glut',d:'fields so full of strawberries that the farmers have given up picking',sea:1,f:c=>flFlat(c)&&flFarm(c),fx:[['food',3,'h',12],['happy',2,'l',24]],ok:'They picked until their fingers were red, and ate roughly one in three.',h:'Strawberries going begging {P}',nw:4},
  /* autumn */
  harvest:{n:'Harvest fair',a:'a harvest fair',d:'a harvest fair with prize marrows and very competitive jam',sea:2,f:c=>flFarm(c),fx:[['foodPct',0.25,'l',48]],ok:'They came back with prize marrows, new seed, and the secret of a very good chutney.',h:'Harvest fair {P}',nw:6},
  mushroom:{n:'Mushroom glut',a:'a mushroom glut',d:'a wood where the mushrooms came up overnight in their millions',sea:2,f:c=>flFor(c)||flMar(c),fx:[['food',4,'h',12],['happy',1,'l',24]],ok:'Baskets of ceps and chanterelles, and only one that the experts asked them to put down slowly.',h:'Mushrooms everywhere {P}',nw:3},
  cider:{n:'Cider pressing',a:'a cider pressing',d:'orchards heavy with apples and a press that runs all night',sea:2,f:c=>flFarm(c)||flFor(c),fx:[['goods',2,'l',36],['happy',2,'l',24]],ok:'They pressed, bottled and tasted, in roughly that order and then in the reverse.',h:'Cider pressing {P}',nw:4},
  geese:{n:'Migrating geese',a:'a skein of migrating geese',d:'ten thousand geese resting on their way south',sea:2,f:c=>flMar(c)||(flFarm(c)&&MAP.coast[c]<=2),fx:[['tour',2,'l',36],['food',2,'h',12]],ok:'Ten thousand geese stopped over, honked at the government, and moved on.',h:'Geese stop over {P}',nw:4},
  /* the deep sea (2026-11-26): ds marks them, bd the depth they lie at (0 the shelf, 1 deep water, 2 the abyss); a
     salvage ship from a Harbour reaches them, never a party ("deep-sea finds" below) */
  pearls:{ds:1,bd:0,n:'Pearl bed',a:'a pearl bed',d:'an oyster bed so thick with pearls that the divers are using them as ballast',w:2.8,f:()=>true,fx:[['goods',4,'h',18],['happy',2,'l',24]],ok:'The divers came up with sacks of oysters, a pearl the size of a grape, and ears that will pop until spring.',h:'Pearl bed found {P}',nw:4},
  ambergris:{ds:1,bd:0,n:'Ambergris float',a:'an ambergris float',d:'a grey lump of ambergris bobbing on the swell, worth more than its weight in gold and smelling of none of it',w:2.4,f:()=>true,fx:[['goods',3,'l',36],['culture',2,'l',36]],ok:'They hauled the ambergris aboard with long poles and longer faces. The perfumers have already placed their orders.',h:'Ambergris adrift {P}',nw:4},
  galleon:{ds:1,bd:1,n:'Treasure galleon',a:'a treasure galleon',d:'a galleon that went down with its treasure, now sitting upright on the sea bed as if waiting for a crew',w:1.6,f:()=>true,fx:[['goods',6,'h',18],['prosper',0.03,'l',48]],ok:'Chest after chest of doubloons came up on the winch, and one chest of very old socks, which nobody wanted to open twice.',h:'Treasure galleon sighted {P}',nw:7},
  galley:{ds:1,bd:1,n:'Sunken league galley',a:'a sunken league galley',d:'a galley of the old harbour league, its oars still in their locks and its cargo still in its jars',w:1.4,f:()=>true,fx:[['culture',4,'h',24],['tour',3,'l',48]],ok:'They raised amphorae, a bronze ram and a ledger in a sealed jar. The historians wept, then argued, then wept again.',h:'League galley found on the sea bed {P}',nw:6},
  strongroom:{ds:1,bd:2,n:'Bullion steamer’s strongroom',a:'a bullion steamer’s strongroom',d:'the strongroom of a steamer that sank with a fortune in bullion, locked, and waiting in the dark',w:0.8,f:()=>true,fx:[['goods',8,'h',24],['prosper',0.05,'l',48]],ok:'The divers cut the door, found the bullion, and found a note from the purser apologising for the inconvenience.',h:'Bullion steamer found in the abyss {P}',nw:8},
  seameteor:{ds:1,bd:2,n:'Sea-floor meteorite',a:'a sea-floor meteorite',d:'a meteorite that fell into the sea long ago, glowing faintly on the bottom of the abyss',w:0.8,f:()=>true,fx:[['sci',5,'h',18],['iron',4,'l',48],['rp',3,'h',18]],ok:'They lifted the meteorite in a net made for whales. It hummed all the way home.',h:'Meteorite glows on the sea floor {P}',nw:7},
  whalefall:{ds:1,bd:2,n:'Whale fall',a:'a whale fall',d:'a whale come to rest on the deep sea floor, now a city for creatures no scientist has named',w:0.8,f:()=>true,fx:[['sci',4,'l',48],['tour',3,'l',36]],ok:'The biologists counted forty new species and named one after the ship’s cook, who had dropped his ladle on it.',h:'Whale fall found in the deep {P}',nw:6},
  bathysphere:{ds:1,bd:2,n:'Lost bathysphere',a:'a lost bathysphere',d:'a diving sphere whose cable parted, with its crew still inside, playing cards',w:0.8,f:()=>true,fx:[['sci',4,'h',24],['happy',3,'l',36]],ok:'They brought the bathysphere up with its crew, who were three days into a game of cards and asked to finish the hand.',h:'Lost bathysphere found {P}',nw:8},
  /* the weather's: a storm at sea sends a freighter down in deep water (dsWxAt) */
  foundered:{ds:1,bd:1,n:'Foundered freighter',a:'a foundered freighter',d:'a freighter sent down by the storm, its holds still full',w:0,wx:['storm','blizzard'],f:()=>true,fx:[['goods',5,'h',12],['iron',3,'l',36]],ok:'They pumped the holds and hauled up crates of machine parts, bales of wool and a piano that still plays, mostly.',h:'Freighter founders in the storm {P}',nw:6},
  /* the seasons' */
  whales:{ds:1,bd:0,sea:0,n:'Whale migration',a:'a whale migration',d:'a pod of great whales on its way north, close enough to count',f:()=>true,fx:[['tour',4,'l',36],['happy',2,'l',24]],ok:'The whales sang, the crew sang back, and the whales, to everyone’s relief, carried on singing.',h:'Whales pass {P}',nw:5},
  coral:{ds:1,bd:0,sea:1,n:'Coral spawning',a:'a coral spawning',d:'a reef spawning on a warm summer night, the water thick with pink snow and pearl divers',f:()=>true,fx:[['tour',3,'l',36],['goods',3,'h',12]],ok:'The reef spawned under a full moon, the divers bought pearls from the divers already there, and everyone stayed up far too late.',h:'Reef spawns {P}',nw:5},
  swell:{ds:1,bd:1,sea:2,n:'Storm-swell wreck',a:'a storm-swell wreck',d:'an old wreck lifted out of the sand by the autumn swell, its hatches open for the first time in a century',f:()=>true,fx:[['goods',5,'h',12],['timber',4,'l',36]],ok:'The swell had done the digging. They did the lifting: brass fittings, oak beams and a ship’s cat’s collar.',h:'Autumn swell uncovers a wreck {P}',nw:5},
  iceship:{ds:1,bd:1,sea:3,n:'Ghost ship in an iceberg',a:'a ghost ship in an iceberg',d:'a sailing ship frozen into a drifting iceberg, masts and all',fs:()=>true,f:(c,x)=>flCold(c,x,1),fx:[['culture',3,'l',48],['tour',3,'h',24]],ok:'They cut the ship out of the ice. Its log ended in the middle of a sentence about the weather, which was, they noted, very cold.',h:'Ghost ship drifts by in an iceberg {P}',nw:7},
  /* the trench (13 December 2026): only an Abyssal Yard's ships go so deep; dealt by tw from lanes of their own, never by w */
  armada:{ds:1,bd:3,n:'Drowned treasure fleet',a:'a drowned treasure fleet',d:'a whole treasure fleet that went down together in one hurricane, lying in a line along the floor of the trench',w:0,tw:1,f:()=>true,fx:[['goods',10,'h',24],['prosper',0.06,'l',48]],ok:'The winches ran for two days. The fleet’s admiral had kept a ledger of every chest, and every chest was there, which has never happened before in the history of ledgers.',h:'Drowned treasure fleet found in the trench {P}',nw:9},
  smokers:{ds:1,bd:3,n:'Black smoker field',a:'a black smoker field',d:'chimneys of scalding water on the floor of the trench, crusted with ore and busy with creatures no textbook mentions',w:0,tw:1,f:()=>true,fx:[['sci',6,'h',24],['iron',5,'l',48],['rp',4,'h',18]],ok:'They brought up ore, samples and a crab that glows. The crab has been given a laboratory of its own and is not sharing it.',h:'Black smokers found in the trench {P}',nw:8},
  leviathan:{ds:1,bd:3,n:'Leviathan’s bones',a:'the bones of a leviathan',d:'the skeleton of a sea creature far larger than any whale, lying where it fell on the floor of the trench',w:0,tw:0.8,f:()=>true,fx:[['culture',5,'h',24],['tour',5,'l',48]],ok:'They raised one vertebra, which needed a ship of its own. The Museum has knocked through a wall for it.',h:'Leviathan’s bones found in the trench {P}',nw:9}
};
const FL_KEYS=Object.keys(FL_KINDS),FL_LAND=FL_KEYS.filter(k=>!FL_KINDS[k].ds),FL_SEA_KINDS=[0,1,2,3].map(s=>FL_LAND.filter(k=>FL_KINDS[k].sea===s)),FL_PLAIN=FL_LAND.filter(k=>FL_KINDS[k].sea==null&&FL_KINDS[k].w>0);
/* the bonuses: what they are called, how they are shown, and the most that stacks */
const FL_FX={food:['food','r'],timber:['timber','r'],iron:['iron','r'],oil:['oil','r'],goods:['goods','r'],happy:['happiness','s'],tour:['tourism','s'],culture:['culture','s'],sci:['science','s'],
  army:['army strength','p'],growth:['population growth','p'],prosper:['prosperity','p'],foodPct:['food production','p'],rp:['research points','d']};
const FL_CAP={food:20,timber:15,iron:12,oil:12,goods:15,happy:8,tour:10,culture:10,sci:10,army:0.15,growth:0.2,prosper:0.1,foodPct:0.4,rp:6};
const FL_STAT={happy:'happy',tour:'tour',culture:'culture',sci:'sci'};
const FL_TIERS=[['Mishap',0.35],['Slim pickings',0.6],['A fair share',1],['A rich haul',1.35],['A legendary haul',1.7]];
const FL_TABLE=[['1','Mishap: a third of the bonus'],['7 or less','Slim pickings: 60%'],['8 to 13','A fair share: the full bonus'],['14 to 18','A rich haul: 135%'],['19 or more, or a 20','A legendary haul: 170%']];
const FL_CONSOL=[['happy',1,'l',12]];

/* ── the lattice: each lane owns its own points, five hexes apart; a site stands on its point or a neighbour ── */
let FLG=null;
/* e: the era of the frame (flEra): 0 the old map's lattice (the Southern Reaches' new rows left out, as before), 1 the whole map's */
function flGrid(e){
  e=SOUTH&&e?1:0;if(!FLG||FLG.reg!==REG.id||FLG.N!==MAP.N)FLG={reg:REG.id,N:MAP.N,g:[null,null]};if(FLG.g[e])return FLG.g[e];
  const t0=performance.now(),C=MAP.COLS,ROWS=e||!SOUTH?MAP.ROWS:FRONT_ROWS,lanes=Array.from({length:FL_LANES},()=>[]),npc=Object.values(MAP.npcLoc||{}),pt=new Map();
  const bad=c=>{if(c<0||MAP.T[c]<2)return true;const r=(c/C)|0,q=c%C;if(r<1||q<1||r>=ROWS-1||q>=C-1)return true;if(SITE_AT.has(c))return true;for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j<0||SITE_AT.has(j))return true;}for(const k of npc)if(hexDist(k,c)<3)return true;return false;};
  for(let r=2,j=0;r<ROWS-1;r+=FL_SPACE,j++)for(let q=2+(j&1?2:0);q<C-1;q+=FL_SPACE){
    const c=r*C+q,cells=[c];for(let d=0;d<6;d++){const x=MAP.nbr[c*6+d];if(x>=0)cells.push(x);}
    const ok=cells.filter(x=>!bad(x));if(!ok.length)continue;const L=hash('flpt:'+REG.id+':'+q+':'+r)%FL_LANES;
    for(const x of ok){lanes[L].push(x);pt.set(x,c);}}
  return FLG.g[e]={lanes,pt,byK:new Map(),ms:performance.now()-t0};
}
/* the era of lane k's frame f: 1 when it began at SOUTH_AT or later, on a map with the Southern Reaches */
function flEra(k,f){return SOUTH&&flOff(k)+f*FL_FRAME>=SOUTH_AT?1:0;}
/* a lane's cells where a kind may stand (static fits only; the cold is checked at the time) */
function flCands(k,kind,e){const G=flGrid(e),key=k+':'+kind;let v=G.byK.get(key);if(v)return v;const K=FL_KINDS[kind],f=K.fs||K.f;
  v=G.lanes[k].filter(c=>{try{return !!f(c);}catch(e){return false;}});G.byK.set(key,v);return v;}

/* ── lanes and frames ── */
const flMemo=new Map();
function flOff(k){return (hash('flo:'+REG.id+':'+k)%4320)*60000;}
/* the stretches of lane k in frame f: [{k,f,j,b,L,gap,sea}] */
function flFrame(k,f){
  if(k>=FL_LANES)return dsFrame(k,f);
  const key='F'+REG.id+':'+k+':'+f;let out=flMemo.get(key);if(out)return out;if(flMemo.size>3000)flMemo.clear();
  const F0=flOff(k)+f*FL_FRAME,end=F0+FL_FRAME,r=rng(hash('flf:'+REG.id+':'+k+':'+f));out=[];let pos=F0,j=0;
  while(end-pos>=FL_MIN){
    const gap=k>=FL_ALWAYS&&r()<0.5;let L=gap?FL_MIN+r()*26*FL_H:FL_MIN+(FL_MAX-FL_MIN)*Math.pow(r(),3.2);L=Math.round(L/60000)*60000;
    if(end-pos-L<FL_MIN)L=end-pos;let sea=-1;
    if(!gap&&r()<FL_SEA_P){const I=flSeason(pos),se=I.end;
      if(se-pos>=FL_MIN){if(pos+L<=se)sea=I.si;else{const L2=se-pos,rest=end-pos-L2;if(rest>=FL_MIN||rest<=0){L=L2;sea=I.si;}}}}
    out.push({k,f,j,b:pos,L,gap,sea});pos+=L;j++;}
  flMemo.set(key,out);return out;
}
/* the region's season at t and when it ends: midnight UTC on the first day of the next season (the real calendar) */
function flSeason(t){const I=seaInfo(t);return {si:I.si,end:I.nextAt};}
function flFrameOf(k,t){return Math.floor((t-flOff(k))/FL_FRAME);}
/* weather in the hours before a stretch begins: a storm or blizzard over the lane's coast or forest (each storm belongs to one lane, so it brings one find at most) */
function flWxAt(k,b,e){
  const coast=flCands(k,'wreck',e),wood=flCands(k,'timber',e);if(!coast.length&&!wood.length)return null;
  for(const dt of [0.5,1.5,2.5]){let L;try{L=wxSys(b-dt*FL_H);}catch(e){return null;}
    for(const q of L){if(q.e<0.3||(q.s.type!=='storm'&&q.s.type!=='blizzard')||hash('flw:'+q.s.id)%FL_LANES!==k)continue;const lim=wxCore(q.e)+0.25,hit=a=>a.filter(c=>wxDist(q,MAP.cx[c],MAP.cy[c])<lim);
      const hc=hit(coast);if(hc.length)return {kind:'wreck',cells:hc,s:q.s};const hw=hit(wood);if(hw.length)return {kind:'timber',cells:hw,s:q.s};}}
  return null;
}
/* the plain kinds dealt out for one 72-hour block: a shuffle weighted by how common each kind is */
function flPerm(blk,bh){const key='P'+REG.id+':'+blk;let v=flMemo.get(key);if(v)return v;const r=rng(bh),a=FL_PLAIN.map(k=>[Math.pow(r(),1/FL_KINDS[k].w),k]);a.sort((x,y)=>y[0]-x[0]);v=a.map(x=>x[1]);flMemo.set(key,v);return v;}
/* the site of one stretch: its kind and cell, decided once */
function flSite(seg){
  if(seg.k>=FL_LANES)return dsSite(seg);
  const key=REG.id+':'+seg.k+':'+seg.f+':'+seg.j;let s=flMemo.get('S'+key);if(s)return s;
  const r=rng(hash('fls:'+key)),x={p:seaPhase(seg.b+seg.L/2)},pick=a=>a[Math.floor(r()*a.length)],era=flEra(seg.k,seg.f);let kind=null,cell=-1,wx=null;
  const place=kd=>{const K=FL_KINDS[kd],c=K.fs?flCands(seg.k,kd,era).filter(q=>{try{return !!K.f(q,x);}catch(e){return false;}}):flCands(seg.k,kd,era);return c.length?pick(c):-1;};
  /* each lane prefers its own share of the kinds, dealt afresh every 72 hours, so two of a kind are seldom about at once */
  const blk=Math.floor(seg.b/FL_FRAME),bh=hash('flb:'+REG.id+':'+blk);
  if(seg.sea>=0){const A=FL_SEA_KINDS[seg.sea],o=(seg.k+bh)%A.length,opts=A.slice(o).concat(A.slice(0,o));
    for(const kd of opts){const c=place(kd);if(c>=0){kind=kd;cell=c;break;}}}
  if(!kind){const w=flWxAt(seg.k,seg.b,era),u=r();if(w&&u<0.8){kind=w.kind;cell=pick(w.cells);wx=w.s.name||wxPhrase(w.s);}}
  if(!kind){const P=flPerm(blk,bh).filter((q,i)=>i%FL_LANES===seg.k);while(P.length&&!kind){const kd=P.splice(Math.floor(r()*P.length),1)[0],c=place(kd);if(c>=0){kind=kd;cell=c;}}}
  if(!kind){const pool=FL_PLAIN.slice();for(let tries=0;tries<pool.length&&!kind;tries++){let tot=0;for(const kd of pool)tot+=FL_KINDS[kd].w;let u=r()*tot,kd=pool[pool.length-1];for(const q of pool){u-=FL_KINDS[q].w;if(u<0){kd=q;break;}}
    const c=place(kd);if(c>=0){kind=kd;cell=c;}else pool.splice(pool.indexOf(kd),1);}}
  s={key,k:seg.k,f:seg.f,j:seg.j,b:seg.b,L:seg.L,e:seg.b+seg.L,kind:kind||'circus',c:cell,sea:kind&&FL_KINDS[kind].sea!=null?FL_KINDS[kind].sea:-1,wx};
  flMemo.set('S'+key,s);return s;
}
/* the sites alive at time t */
function flAlive(t){
  t=t==null?flNow():t;const out=[];
  for(let k=0;k<FL_LANES;k++){const f=flFrameOf(k,t);for(const g of flFrame(k,f)){if(g.gap||t<g.b||t>=g.b+g.L)continue;const s=flSite(g);if(s.c>=0)out.push(s);}}
  return out.sort((a,b)=>a.e-b.e||a.k-b.k);
}
/* the sites that appeared in [t0, t1) */
function flSpawns(t0,t1){
  const out=[];for(let k=0;k<FL_LANES;k++)for(let f=flFrameOf(k,t0);f<=flFrameOf(k,t1);f++)for(const g of flFrame(k,f)){if(g.gap||g.b<t0||g.b>=t1)continue;const s=flSite(g);if(s.c>=0)out.push(s);}
  return out.sort((a,b)=>a.b-b.b||a.k-b.k);
}
/* a site from its key, in this region only, and never for a frame far from now */
function flByKey(key){
  if(typeof key!=='string'||!FL_KEY_RE.test(key))return null;const [rg,ks,fs,js]=key.split(':');if(rg!==REG.id)return null;
  const k=+ks,f=+fs,j=+js,t=flNow();if(k>=FL_LANES&&!dsLaneOk(k,flEra(k,f)))return null;if(Math.abs(f-flFrameOf(k,t))>4)return null;
  const g=flFrame(k,f)[j];if(!g||g.gap)return null;const s=flSite(g);return s.c>=0?s:null;
}
function flKindOf(s){return FL_KINDS[s.kind]||FL_KINDS.circus;}
function flLabel(s){return flKindOf(s).n;}

/* ── claims: every viewer sorts every party in the region by arrival ── */
let flCM={k:'',v:null};
function flPartyOk(p){return !!p&&typeof p==='object'&&typeof p.k==='string'&&Number.isFinite(p.s)&&Number.isFinite(p.a)&&p.a>p.s&&p.a-p.s<=95*60000&&p.a-p.s>=9*60000&&Number.isInteger(p.r)&&p.r>=1&&p.r<=20&&Number.isFinite(p.m)&&Math.abs(p.m)<=20;}
function flClaims(){
  if(flCM.v&&flCM.n===S.nation&&flCM.w===S.world&&flCM.reg===REG.id)return flCM.v;
  const docs=tradeDocs(),k=REG.id+'|'+docs.map(([id,d])=>id+':'+(d.updatedAt||0)+':'+(Array.isArray(d.fl)?d.fl.length:0)).join('|');
  if(flCM.k===k&&flCM.v){flCM.n=S.nation;flCM.w=S.world;return flCM.v;}
  const by=new Map(),mine=new Map();
  for(const [id,d] of docs){if(!Array.isArray(d.fl))continue;const one=new Map();
    for(const p of d.fl.slice(-FL_N)){if(!flPartyOk(p))continue;const s=flByKey(p.k);if(!s||p.s<s.b-60000||p.s>=s.e)continue;const o=one.get(s.key);if(!o||p.a<o.a)one.set(s.key,{id,s:p.s,a:p.a,r:p.r,m:Math.round(p.m),site:s,hm:p.hm,hl:p.hl});}
    for(const [sk,e] of one){if(!by.has(sk))by.set(sk,{site:e.site,list:[]});by.get(sk).list.push(e);}}
  for(const C of by.values()){
    C.list.sort((a,b)=>a.a-b.a||(a.id<b.id?-1:a.id>b.id?1:0));let n=0;C.filled=null;
    for(const e of C.list){if(e.a>=C.site.e){e.place=-1;continue;}if(n<FL_PLACES){e.place=++n;e.first=n===1;if(n===FL_PLACES)C.filled=e.a;}else e.place=0;
      e.tier=e.place>0?flTier(e):-1;
      if(!mine.has(e.id))mine.set(e.id,[]);mine.get(e.id).push(e);}
    for(const e of C.list)if(e.place===-1){if(!mine.has(e.id))mine.set(e.id,[]);mine.get(e.id).push(e);}}
  flCM={k,n:S.nation,w:S.world,reg:REG.id,v:{by,mine,k}};return flCM.v;
}
/* what a site looks like at time t: places taken by arrivals so far, parties on the way */
function flState(s,t){
  t=t==null?flNow():t;const C=flClaims().by.get(s.key),me=myId(),L=C?C.list:[];
  const got=L.filter(e=>e.place>0&&e.a<=t),way=L.filter(e=>e.a>t&&e.a<s.e);
  return {got,way,taken:got.length,mine:got.some(e=>e.id===me),going:way.some(e=>e.id===me),full:got.length>=FL_PLACES,filled:C?C.filled:null,list:L};
}
function flTier(e){if(e.r===1)return 0;const eff=e.r+e.m+(e.first?2:0);if(e.r===20||eff>=19)return 4;if(eff>=14)return 3;if(eff>=8)return 2;return 1;}

/* ── bonuses: worked out from the claims and the time, never stored ── */
function flDecay(age,mode,h){if(!(age>=0))return 0;const H=h*FL_H;if(mode==='l')return age>=H?0:1-age/H;const D=4*H;if(age>=D)return 0;return (Math.pow(0.5,age/H)-1/16)/(15/16);}
function flSpan(mode,h){return (mode==='l'?h:4*h)*FL_H;}
/* the claims a nation holds, with each bonus and its start: from the shared claims in this region, or for parties
   sent from a region it has since left, from the place, tier and kind stamped on hearing the report. A deep-sea find's
   haul is its tier times the Harbour's multiplier stamped on the voyage (hm) times its share by place (DS_PLACE); the
   outfitters' Pack Ponies and Preserves are for parties on foot and leave it alone. */
function flHeld(id,doc){
  const out=[],E=flClaims().mine.get(id)||[],X=xuFlK(doc||flDocOf(id)),fx=(f,K)=>X.h===1||K&&K.ds?f:f.map(([st,v,mode,h])=>[st,v,mode,h*X.h]);
  const mul=(K,tier,place,hm)=>K&&K.ds?FL_TIERS[tier][1]*dsMult(hm,place):FL_TIERS[tier][1]*X.m;
  for(const e of E){if(e.place===-1)continue;const K=flKindOf(e.site);out.push({key:e.site.key,kind:e.site.kind,a:e.a,place:e.place,first:!!e.first,tier:e.tier,clean:e.place===0,fx:fx(e.place===0?FL_CONSOL:K.fx,K),mult:e.place===0?1:mul(K,e.tier,e.place,e.hm),site:e.site,deep:!!K.ds});}
  if(doc&&Array.isArray(doc.fl))for(const p of doc.fl){if(!flPartyOk(p)||!(p.p>=0)||typeof p.k!=='string'||p.k.split(':')[0]===REG.id)continue;const K=FL_KINDS[p.kd];if(!K)continue;
    const cl=p.p===0,q=clamp(p.q|0,0,4);out.push({key:p.k,kind:p.kd,a:p.a,place:p.p,first:p.p===1,tier:cl?-1:q,clean:cl,fx:fx(cl?FL_CONSOL:K.fx,K),mult:cl?1:mul(K,q,p.p,p.hm),site:null,deep:!!K.ds});}
  return out;
}
/* every active bonus at time t: [{stat, v0, v, mode, h, a, end, kind, …}] */
function flBonusList(id,doc,t){
  t=t==null?flNow():t;const out=[];
  for(const c of flHeld(id,doc))for(const [st,v,mode,h] of c.fx){if(st==='rp'&&typeof btRP!=='function')continue;const age=t-c.a,f=flDecay(age,mode,h);if(f<=0)continue;
    out.push({stat:st,v0:v*c.mult,v:v*c.mult*f,f,mode,h,a:c.a,end:c.a+flSpan(mode,h),kind:c.kind,key:c.key,clean:c.clean,tier:c.tier,place:c.place,deep:c.deep});}
  return out;
}
/* the totals at time t, each within its cap: the land's finds and the deep sea's each have caps of their own
   (FL_CAP for both), so a richer Harbour's haul is not lost under the land's */
function flRaw(L){const o={land:{},deep:{}};for(const b of L){const p=b.deep?o.deep:o.land;p[b.stat]=(p[b.stat]||0)+b.v;}return o;}
function flTotals(L){const R=flRaw(L),o={};for(const p of [R.land,R.deep])for(const k in p)o[k]=(o[k]||0)+Math.min(p[k],FL_CAP[k]);return o;}
let flFM={k:'',v:new Map()};
function flFx(id,doc,t){
  t=t==null?flNow():t;const k=Math.floor(t/60000)+'|'+flClaims().k+'|'+(doc&&doc.updatedAt||0);
  if(flFM.k!==k)flFM={k,v:new Map()};const key=id+'|'+(doc&&doc.updatedAt||0);let v=flFM.v.get(key);
  if(!v){v=flTotals(flBonusList(id,doc,t));flFM.v.set(key,v);}return v;
}
/* the record's id: your own, or another player's in this region */
const flIds=new WeakMap();
/* a copy the Assembly makes of a nation (asmRecs) carries the id the server gave it, so its finery, founder's number and
   seal are found like the original's */
function flIdOf(n){if(!n||n.npc)return null;if(n===S.nation)return myId();if(typeof n._civicId==='string'&&n._civicId)return n._civicId;let v=flIds.get(n);if(v)return v;for(const id of Object.keys(S.world||{}))if(S.world[id]===n){flIds.set(n,id);return id;}return null;}
function flDocOf(id){return id===myId()?S.nation:(S.world||{})[id]||null;}

/* ── where the bonuses act ──
   Resources a day: the stockRates wrapper (it composes with the colony income wrapped round it before). The
   stockpile itself integrates the fading rate between saves (the stockNow wrapper), so a bonus counts in full
   however long a player stays away. Army, prosperity and growth: the economy's effect multipliers, from a
   wrapper on economy() that keeps the raw figures and lays the bonuses over them once a minute. Happiness,
   tourism, culture and science are stored in n.s and change only through decisions, so a fading bonus is
   added where the game derives figures from them instead: the Statistics almanac, the Museum's visitors,
   the roll of every expedition and fleeting party, and H's research points when the belt exists. */
let flInStock=0,flOff0=false;
function flResRate(n,b){const o={};for(const r of RES)if(b[r])o[r]=b[r];if(b.foodPct){try{const E=economy(),i=E.byDoc.get(n);if(i!==undefined)o.food=(o.food||0)+E.prod.food[i]*b.foodPct;}catch(e){}}return o;}
stockRates=(f=>function(n){const o=f.apply(this,arguments);if(flInStock||flOff0)return o;
  try{const id=flIdOf(n);if(id){const a=flResRate(n,flFx(id,n));for(const r in a)if(r in o)o[r]+=a[r];}}catch(e){}return o;})(stockRates);
/* the resources the fading bonuses add between t0 and t1 (in days), with the caps, integrated piece by piece */
function flStockAdd(id,n,t0,t1){
  const H=flHeld(id,n),o={};if(!H.length)return o;let any=false;
  const marks=new Set([t0,t1]);for(const c of H)for(const [st,,mode,h] of c.fx){if(!(st in FL_FX)||FL_FX[st][1]!=='r'&&st!=='foodPct')continue;const e=c.a+flSpan(mode,h);if(e<=t0||c.a>=t1)continue;any=true;for(const t of [c.a,e])if(t>t0&&t<t1)marks.add(t);}
  if(!any)return o;
  const pts=[...marks].sort((a,b)=>a-b),rate=t=>flResRate(n,flTotals(flBonusList(id,n,t)));
  for(let q=1;q<pts.length;q++){const a=pts[q-1],b=pts[q],N=6,h=(b-a)/N;if(h<=0)continue;
    for(let i=0;i<=N;i++){const w=(i===0||i===N?1:i%2?4:2)*h/3/DAY,R=rate(a+i*h+(i===0?1:i===N?-1:0));for(const r in R)o[r]=(o[r]||0)+R[r]*w;}}
  return o;
}
stockNow=(f=>function(n,now){flInStock++;let o;try{o=f.apply(this,arguments);}finally{flInStock--;}
  if(flOff0)return o;
  try{const t1=now||Date.now(),t0=(n&&n.stockAt)||t1,id=t1>t0&&flIdOf(n);if(id){const add=flStockAdd(id,n,t0,t1),st=(n&&n.stock)||START_STOCK;for(const r of RES)if(add[r]>0&&num0(st[r])<stockCap(n,t1))o[r]=stockLimit(n,r,o[r]+add[r],o[r]);}}catch(e){}
  return o;})(stockNow);
/* army, prosperity and growth: laid over the raw multipliers, refreshed each minute or when a record changes */
economy=(f=>function(){const v=f.apply(this,arguments);try{flEcon(v);}catch(e){}return v;})(economy);
function flEcon(v){
  if(!v||!Array.isArray(v.eff))return;if(!v.flRaw||(v.eff!==v.flMade&&v.eff!==v.flRaw)){v.flRaw=v.eff;v.flK=null;}
  const t=flNow(),k=Math.floor(t/60000)+'|'+(flOff0?0:1);if(v.flK===k&&v.flN===S.nation&&v.flW===S.world)return;
  v.eff=v.flRaw.map((e,i)=>{const x=v.T.list[i];if(!x||x.npc||flOff0)return e;const b=flFx(x.id,x.n,t);if(!b.army&&!b.growth&&!b.prosper)return e;
    return Object.assign({},e,{army:e.army*(1+(b.army||0)),prosper:e.prosper*(1+(b.prosper||0)),growth:clamp(e.growth*(1+(b.growth||0)),0.5,1.6)});});
  v.flMade=v.eff;v.flK=k;v.flN=S.nation;v.flW=S.world;
}
/* happiness, tourism, culture and science as the derived figures see them */
function flStatsOf(id,n){
  const s=n&&n.s;if(!s||!id||flOff0)return s;let b;try{b=flFx(id,n);}catch(e){return s;}
  let o=null;for(const k in FL_STAT)if(b[k]){o=o||Object.assign({},s);o[FL_STAT[k]]=clamp((s[FL_STAT[k]]||0)+b[k],0,100);}
  return o||s;
}
if(typeof muVisitors==='function')muVisitors=(f=>function(n,now){try{const id=flIdOf(n),s=id&&flStatsOf(id,n);if(s&&s!==n.s)return f.call(this,Object.assign({},n,{s}),now);}catch(e){}return f.apply(this,arguments);})(muVisitors);
/* the science bonus lifts the roll of the permanent expeditions too */
const FL_EXPMOD=(n,si,T)=>{const id=n===S.nation?myId():flIdOf(n);if(!id)return [];const s=flStatsOf(id,n);if(!s||s===n.s)return [];const d=Math.floor(s.sci/20)-Math.floor(n.s.sci/20);return d?[['fading science bonus',d]]:[];};
EXP_MODS.push(FL_EXPMOD);
/* research points for H's belt: a meteorite's samples */
if(typeof btRateParts==='function')btRateParts=(f=>function(n,now){const o=f.apply(this,arguments);try{const id=flIdOf(n),b=id&&flFx(id,n,now||flNow());if(b&&b.rp>=0.05&&Array.isArray(o))o.push(['Meteorite samples, fading',Math.round(b.rp*10)/10]);}catch(e){}return o;})(btRateParts);

/* ── the saved field: n.fl, the nation's own parties, checked like anyone else's ── */
function flNorm(a){
  if(!Array.isArray(a))return [];const out=[],lim=flNow()+FL_H;
  for(const e of a.slice(-FL_N*2)){
    if(!e||typeof e!=='object'||Array.isArray(e)||typeof e.k!=='string'||e.k.length>48||!FL_KEY_RE.test(e.k))continue;
    const o={k:e.k,s:e.s,a:e.a,r:e.r,m:typeof e.m==='number'?Math.round(e.m):NaN};if(!flPartyOk(o)||o.s>lim)continue;
    if(Number.isInteger(e.p)&&e.p>=-1&&e.p<=FL_PLACES)o.p=e.p;if(Number.isInteger(e.q)&&e.q>=0&&e.q<=4)o.q=e.q;if(typeof e.kd==='string'&&FL_KINDS[e.kd])o.kd=e.kd;if(e.h===1)o.h=1;
    /* a salvage ship's voyage: the harbour it sailed from (hb, a hex), its haul multiplier ×100 (hm) and level (hl:
       0 to 5 blocks, 6 a Grand Port, 7 a Salvage Port), and a curio for the Museum it brought home (cu) */
    /* since 13 December 2026: 8 an Admiralty, 9 an Abyssal Yard (hauling up to ×3.5), a curio of the Treasures of the
       Trench (tt-), and the ship that sailed (sh: 0 to 2) */
    if(Number.isInteger(e.hb)&&e.hb>=0&&e.hb<4e6){o.hb=e.hb;o.hm=Number.isInteger(e.hm)?clamp(e.hm,100,350):100;o.hl=Number.isInteger(e.hl)?clamp(e.hl,0,9):0;if(typeof e.cu==='string'&&/^t[dt]-[a-z]{2,16}$/.test(e.cu))o.cu=e.cu;if(e.sh===0||e.sh===1||e.sh===2)o.sh=e.sh;}
    out.push(o);}
  return out.slice(-FL_N);
}
NORM_HOOKS.push((n,d)=>{const v=flNorm(d&&d.fl);if(v.length)n.fl=v;else delete n.fl;});
/* parties older than a week are forgotten when the nation next saves */
COMMIT_HOOKS.push((n,old,now)=>{if(Array.isArray(n.fl)){const v=n.fl.filter(e=>e&&now-e.a<FL_KEEP).slice(-FL_N);if(v.length)n.fl=v;else delete n.fl;}return [];});

/* ── sending a party ── */
let flDM={T:null,i:-1,d:null};
/* hexes from the nation's land to every cell, as the crow flies (one breadth-first pass over the grid) */
function flDist(T,mi){
  if(flDM.T===T&&flDM.i===mi&&flDM.d)return flDM.d;
  const N=MAP.N,d=new Int16Array(N).fill(-1),q=new Int32Array(N);let h=0,tl=0;
  for(let c=0;c<N;c++)if(T.owner[c]===mi){d[c]=0;q[tl++]=c;}
  while(h<tl){const c=q[h++],v=d[c]+1;for(let k=0;k<6;k++){const j=MAP.nbr[c*6+k];if(j>=0&&d[j]<0){d[j]=v;q[tl++]=j;}}}
  flDM={T,i:mi,d};return d;
}
function flRange(n){return expRange(n)+10+2*x3(n,'swift','air');}
function flMins(d,rg){return Math.round(10+80*Math.min(1,d/Math.max(1,rg)));}
function flCost(d){return {food:4+Math.round(d*0.2),goods:2+Math.round(d*0.1)};}
/* the roll's modifiers, as for an expedition: science (with any fading bonus), education, the navy for coastal finds,
   mountain troops in the hills, a genius, the weather forecast over the site when the party arrives, foreign soil,
   and the other expedition modifiers that fit (the Oracle) */
function flParts(n,s,T,ta){
  const sx=flStatsOf(myId(),n)||n.s,p=pol(n),K=flKindOf(s),out=[],sci=Math.floor(sx.sci/20),edu=Math.floor(n.s.edu/25);
  if(sci)out.push(['science',sci]);if(edu)out.push(['education',edu]);
  if(K.co&&p.navalFleet)out.push(['the navy',2]);
  if(p.mountainTroops&&MAP.T[s.c]>=3)out.push(['mountain troops',2]);
  if(cabTrait(n,'genius'))out.push(['a genius in the cabinet',1]);
  try{const o=wxOver(s.c,ta);if(o&&WX_TYPES[o.s.type].exp<0)out.push([(o.s.type==='storm'?'a storm':wxPhrase(o.s))+' over the site on arrival',WX_TYPES[o.s.type].exp]);}catch(e){}
  const mi=T.byId[myId()],o=T.owner[s.c];if(o>=0&&o!==mi){out.push(['foreign soil',-1]);if(xb(n,'gear','envoy')>=3)out.push(['envoys’ kit',1]);}
  for(const q of XU_FLMOD(n))out.push(q);
  for(const h of EXP_MODS){if(h===FL_EXPMOD)continue;try{const r=h(n,-1,T);if(Array.isArray(r))for(const q of r)if(Array.isArray(q)&&typeof q[0]==='string'&&Number.isFinite(q[1])&&!/over the site/.test(q[0]))out.push([q[0],q[1]]);}catch(e){}}
  return out;
}
/* a party on foot: every entry of n.fl that is not a salvage ship's voyage (dsVoyages) */
function flParties(n){return ((n&&n.fl)||[]).filter(e=>e&&e.hb==null).sort((a,b)=>a.s-b.s);}
function flOut(n,t){return flParties(n).find(e=>e.a>t)||null;}
function flReady(n,t){const P=flParties(n);if(!P.length)return 0;const last=Math.max(...P.map(e=>e.a)),cd=xuParty(n).cd;return last+cd>t?last+cd:0;}
/* how many parties may be out or resting at once: two with Twin Parties at gold III ("the outfitters, tier III"), else one;
   and when each party that is out or resting frees its place, soonest first */
function flSlots(n){return x3(n,'swift','twin')>=5?2:1;}
function flBusy(n,t){const cd=xuParty(n).cd;return flParties(n).map(e=>e.a+cd).filter(f=>f>t).sort((a,b)=>a-b);}
function flPlan(n,s,t){
  t=t==null?flNow():t;const T=territory(),mi=T.byId[myId()];if(mi===undefined)return {why:'Settle on the map first.'};
  const D=xuFlDist(n,T,mi),d=Math.max(0,D[s.c]),rg=flRange(n),mins=Math.max(10,Math.round(flMins(d,rg)*xuParty(n).t*xuWayK(n,d))),ta=t+mins*60000,cost=flCost(d),parts=flParts(n,s,T,ta),mod=parts.reduce((a,p)=>a+p[1],0);
  const o=T.owner[s.c],owner=o>=0&&o!==mi?T.list[o]:null,st=flState(s,t),P=(n&&n.fl)||[],me=myId();
  const ahead=st.list.filter(e=>e.id!==me&&e.place>=0&&e.a<=ta).length;
  let why='';const out=flOut(n,t),rd=flReady(n,t),two=flSlots(n)>1,bz=two?flBusy(n,t):null;
  if(t>=s.e)why='It has gone.';
  else if(P.some(e=>e.k===s.key)){const e=st.list.find(q=>q.id===me);why=!e?'Your party has been here already. Each nation may claim a find once.':e.a>t?`Your party is on its way here, arriving in ${fmtDur(e.a-t)}.`:e.place>0?`You hold the ${FL_ORD[e.place]} of its five places.`:'Your party found it picked clean. Each nation may try a find once.';}
  else if(st.full)why='Picked clean: all five places are taken.';
  else if(two&&bz.length>=2)why=`Both your parties are out or resting. The next can set out in ${fmtDur(bz[0]-t)}.`;
  else if(!two&&out)why=`Your party is still out, and arrives in ${fmtDur(out.a-t)}. One fleeting party travels at a time.`;
  else if(!two&&rd)why=`Your last party is resting. The next can set out in ${fmtDur(rd-t)}.`;
  else if(d>rg)why=`Out of reach: ${d} hexes away, and a fleeting party travels ${rg}.${pol(n).navalFleet?'':' A navy adds 15.'}`;
  else if(ta>=s.e)why=`It vanishes in ${fmtDur(s.e-t)}, and your party needs ${fmtDur(mins*60000)} to get there.`;
  else{const lack=lacking(cost,stockNow(n,Date.now()));if(lack.length)why=`You need ${list(lack)} more.`;
    else if(owner&&warWith(owner.id).war)why=`You are at war with ${owner.n.name}, so your party cannot cross its land.`;}
  return {d,rg,mins,ta,cost,parts,mod,owner,why,T,st,ahead};
}
function flSend(key){
  const n0=S.nation,s=flByKey(key);if(!n0)return;if(!s){toast('That find has gone.');return;}
  const t=flNow(),P=flPlan(n0,s,t);if(P.why){toast(P.why);return;}
  const now=Date.now(),n=clone(n0),st=stockNow(n0,now);for(const r of RES)st[r]-=P.cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.fl=(n.fl||[]).concat({k:key,s:t,a:P.ta,r:xuCharm(n0,1+hash(myId()+'|'+key+'|'+t)%20,myId()+'|'+key+'|'+t),m:P.mod}).slice(-FL_N);
  let gw='';const gh=Math.round(-2*xuGwK(n0));if(P.owner&&gh<0){n.gw=Object.assign({},n.gw||{});n.gw[P.owner.id]=clamp((n.gw[P.owner.id]||0)+gh,-GW_MAX,GW_MAX);gw=` ${P.owner.n.name} is not thrilled to have your party tramping across its land: ${gwWord(n.gw[P.owner.id]).toLowerCase()} (−${-gh} goodwill).`;}
  const hold=flHold(n0,s,P);xphAdd(n,hold,now);
  commit(n);S.flShow=null;render();
  toast(`Your party has set out for ${flKindOf(s).a} ${placePhrase(s.c)}. It arrives in ${fmtDur(P.mins*60000)}.${gw}${xphSaid(hold.length)}`);
}
/* the recent claims a fleeting party needs to reach find s (xpHoldFor), measured as flPlan measures it */
function flHold(n,s,P){const T=P&&P.T,mi=T&&T.byId[myId()];if(mi===undefined||!s||!(s.c>=0))return [];return xpHoldFor(T,s.c,P.rg,T2=>xuFlDist(n,T2,mi)[s.c]);}

/* ── hearing the report: the place and tier are stamped on the party, so they survive a move to another region ── */
const FL_ORD=['','first','second','third','fourth','fifth'];
const FL_CLEAN=['By the time your party arrived, five other nations had taken everything worth taking. They had a picnic on the spot instead and called it a cultural exchange.',
  'Your party arrived sixth, to find {K} picked clean and a queue at the souvenir stall. They bought a fridge magnet.',
  'They arrived to a sign reading “Back in five minutes”, written by someone who clearly was not.',
  'All five places were taken. Your explorers stayed for the speeches, which were long, and the buffet, which was not.',
  'Your party found {K} already picked clean, so they surveyed it thoroughly and pronounced it “very much over”.'];
const FL_LATE=['Your party arrived to find flattened grass, a lost glove, and a strong sense of having just missed something.',
  'Whatever was here has gone. Your explorers took a photograph of where it had been, which now hangs in the ministry.',
  'They arrived in good time for an event that had ended. The leader of the party insists the map was wrong.'];
const FL_MISHAP='Your party claimed a place, then spent most of its time looking for the map. They brought home a little, and a very long story.';
function flDue(n,t){return flParties(n).filter(e=>!e.h&&e.a<=t);}
/* the next report waiting: a party's, or with ship a salvage ship's (dsHeard counts the haul, picks a curio and notes
   the harbour's part) */
function flHear(ship){
  const n0=S.nation,t=flNow();if(!n0||S.flRolling)return;const due=ship?dsDue(n0,t):flDue(n0,t);if(!due.length)return;
  const p=due[0],s=flByKey(p.k),n=clone(n0),e=n.fl.find(q=>q.k===p.k&&q.s===p.s&&q.a===p.a);if(!e)return;
  const C=s&&flClaims().by.get(s.key),me=C&&C.list.find(q=>q.id===myId()&&q.a===p.a);
  const rep={key:p.k,kind:s?s.kind:(p.kd||''),c:s?s.c:-1,r:p.r,m:p.m,place:me?me.place:-1,first:!!(me&&me.first),tier:me?me.tier:-1,notes:[],ship:!!ship,hb:p.hb,hm:p.hm,hl:p.hl,bd:s?s.bd:-1};
  e.h=1;e.p=rep.place;if(rep.place>0)e.q=rep.tier;if(s)e.kd=s.kind;
  rep.eff=p.r+p.m+(rep.first?2:0);
  if(ship)dsHeard(n,e,rep);
  const before=new Set(Object.keys((n0&&n0.coll)||{}));
  commit(n);
  if(rep.place>=0){const K=FL_KINDS[rep.kind],deep=!!(K&&K.ds),X=deep?{m:1,h:1}:xuFlK(n),fx=rep.place===0?FL_CONSOL:K?K.fx:[],k=rep.place===0?1:FL_TIERS[rep.tier][1]*X.m*(deep?dsMult(p.hm,rep.place):1);
    for(const [st,v,mode,h0] of fx){const h=Math.round(h0*X.h*10)/10;if(st==='rp'&&typeof btRP!=='function')continue;rep.notes.push(`${flFxText(st,v*k)}, ${mode==='h'?`halving every ${h} h until it is gone after ${Math.round(4*h*10)/10} h`:`fading to nothing over ${h} h`}.`);}}
  const got=Object.keys((S.nation&&S.nation.coll)||{}).filter(id=>!before.has(id)&&/^(fl|td)-/.test(id)&&COL_BY_ID[id]);
  for(const id of got)rep.notes.push(`A souvenir for the Museum of Progress: ${colName(COL_BY_ID[id],S.nation)}.`);
  S.flShow=rep;S.flRolling=true;render();
  const done=()=>{S.flRolling=false;render();redrawMaps();};
  if(mfxRM()||(typeof axNoFlash==='function'&&axNoFlash())){done();return;}
  let k=0;const tm=setInterval(()=>{const el=document.getElementById('fl-die-n');if(el)el.textContent=String(1+Math.floor(Math.random()*20));if(++k>=14){clearInterval(tm);done();}},70);
}
/* a bonus in words: “+4 happiness”, “+5 goods a day”, “+8% army strength” */
function flFxText(st,v){const F=FL_FX[st];if(!F)return '';const nm=F[0];
  if(F[1]==='p')return `+${fmtAmt(v*100)}% ${nm}`;if(F[1]==='r')return `+${fmtAmt(v)} ${nm} a day`;if(F[1]==='d')return `+${fmtAmt(v)} ${nm} a day`;return `+${fmtAmt(v)} ${nm}`;}
function flFxShort(K,k){return (K.fx||[]).filter(([st])=>st!=='rp'||typeof btRP==='function').map(([st,v])=>flFxText(st,v*(k||1))).join(', ');}
function flFxRule(mode,h){return mode==='h'?`halving every ${h} h`:`fading over ${h} h`;}
function flDie(val,cls){return dieHTML(val,cls).replace('id="die"','id="fl-die"').replace('id="die-n"','id="fl-die-n"');}

/* ── on the map: a small disc with a pennant (or the season's sign), a ring for the time left and five pips for the
   places; subtle when the whole map shows, a name close up. New finds ripple once as they appear (a still ring with
   reduced motion). ── */
const FL_TAU=Math.PI*2,FL_RIP=2600,flSeen=new Map();
function flOn(){return mapOpt('fleet',true)!==false;}
function flPennant(g,x,y,R,col,dk){const k=R/8.6;g.save();g.translate(x,y);g.scale(k,k);g.lineCap='round';g.lineJoin='round';
  g.strokeStyle=col.ink;g.lineWidth=1.5;g.beginPath();g.moveTo(-2.4,5.8);g.lineTo(-2.4,-5.9);g.stroke();
  g.beginPath();g.moveTo(-1.9,-6);g.lineTo(5.6,-3.3);g.lineTo(-1.9,-0.6);g.closePath();g.fillStyle=dk?'#f2885a':'#cf4f22';g.fill();g.restore();}
function flMarker(g,x,y,R,s,st,col,dk,t,lod,sel,fresh){
  const left=clamp((s.e-t)/s.L,0,1),warn=s.e-t<FL_H,rr=R+2.3;
  if(fresh){g.beginPath();g.arc(x,y,R+6,0,FL_TAU);g.setLineDash([2,2.4]);g.lineWidth=1;g.strokeStyle=col.accent;g.globalAlpha=0.85;g.stroke();g.setLineDash([]);g.globalAlpha=1;}
  g.beginPath();g.arc(x,y,rr+1.6,0,FL_TAU);g.fillStyle=col.sheet;g.globalAlpha=0.6;g.fill();g.globalAlpha=1;
  g.beginPath();g.arc(x,y,R,0,FL_TAU);g.fillStyle=col.sheet;g.fill();
  if(st.mine){g.globalAlpha=dk?0.4:0.26;g.fillStyle=col.accent;g.fill();g.globalAlpha=1;}
  g.lineWidth=sel?2:1;g.strokeStyle=col.ink;g.globalAlpha=sel?1:0.62;g.stroke();g.globalAlpha=1;
  g.beginPath();g.arc(x,y,rr,0,FL_TAU);g.lineWidth=lod?2:1.5;g.strokeStyle=col.ink;g.globalAlpha=0.16;g.stroke();g.globalAlpha=1;
  g.beginPath();g.arc(x,y,rr,-Math.PI/2,-Math.PI/2+FL_TAU*Math.max(0.03,left));g.lineCap='round';g.strokeStyle=warn?col.down:col.accent;g.stroke();g.lineCap='butt';
  if(st.going){g.beginPath();g.arc(x,y,rr+3.2,0,FL_TAU);g.setLineDash([3,2.6]);g.lineWidth=1.2;g.strokeStyle=col.accent;g.stroke();g.setLineDash([]);}
  if(s.ds)dsChest(g,x,y,R,col,dk);else if(s.sea>=0){g.save();g.translate(x,y);const k=R/8.4;g.scale(k,k);seaIcon(g,0,0,s.sea,col,dk);g.restore();}else flPennant(g,x,y,R,col,dk);
  if(lod>=1){const pr=lod===2?1.9:1.45,pd=rr+(lod===2?4.6:3.6),me=myId();
    for(let q=0;q<FL_PLACES;q++){const a=Math.PI/2+(2-q)*(lod===2?0.33:0.4),px=x+Math.cos(a)*pd,py=y+Math.sin(a)*pd,on=q<st.taken,mine=on&&st.got[q]&&st.got[q].id===me;
      g.beginPath();g.arc(px,py,pr,0,FL_TAU);g.fillStyle=on?(mine?col.accent:col.ink):col.sheet;g.fill();g.lineWidth=0.9;g.strokeStyle=col.ink;g.globalAlpha=on?1:0.6;g.stroke();g.globalAlpha=1;}}
}
let flDrawMs=0,flDrawN=0;
function flDraw(M){
  const t0=performance.now();M.cv._fl=null;if(!flOn()||!S.nation)return;
  const t=flNow(),L=flAlive(t).concat(dsAlive(t));if(!L.length)return;
  const g=M.g,col=M.col,z=M.s*HEX_W,lod=z<7?0:z<16?1:2,R=[4.8,7.4,9][lod],dk=rlfDark(col),items=[],now=performance.now(),boxes=M.boxes||[],U=L.some(s=>s.ds)?dsReachSet(S.nation):null;
  g.textAlign='center';g.textBaseline='middle';
  for(const s of L){const [x,y]=M.scr(s.c);if(M.off(x,y))continue;const st=flState(s,t),fresh=t-s.b<FL_H;
    if(!flSeen.has(s.key))flSeen.set(s.key,fresh?now:0);
    const dim=s.ds&&!st.mine&&!st.going&&S.flSel!==s.key&&!(U&&U[s.c]);if(dim)g.globalAlpha=0.55;
    flMarker(g,x,y,R,s,st,col,dk,t,lod,S.flSel===s.key,fresh);if(dim)g.globalAlpha=1;items.push({x,y,key:s.key,st:flSeen.get(s.key)});
    if(lod===2){const left=s.e-t,nm=flLabel(s)+(z>=26?` · ${st.taken}/5 · ${left>=FL_H?Math.floor(left/FL_H)+' h':Math.max(1,Math.ceil(left/60000))+' min'}`:'');
      g.font='600 11px '+MAP_FONT;const tw=mapTW(g,nm),ly=y+R+16,b={x:x-tw/2-3,y:ly-8,w:tw+6,h:15};
      if(!boxes.some(q=>q.x<b.x+b.w&&b.x<q.x+q.w&&q.y<b.y+b.h&&b.y<q.y+q.h)){boxes.push(b);mfxLabel(g,nm,x,ly,col,3);}}}
  g.textBaseline='alphabetic';M.cv._fl={items,R};flDrawMs+=performance.now()-t0;flDrawN++;
}
MAP_LAYERS.push({stage:'top',kinds:['main'],draw:flDraw});
MFX_LAYERS.push({
  busy:(f,rm)=>{if(rm||f.kind!=='main')return false;const F=f.cv._fl;if(!F)return false;const now=performance.now();return F.items.some(it=>it.st&&now-it.st<FL_RIP);},
  draw:(f,g,t,rm,now)=>{if(rm||f.kind!=='main')return;const F=f.cv._fl;if(!F)return;
    for(const it of F.items){if(!it.st)continue;const u=(now-it.st)/FL_RIP;if(u<0||u>=1)continue;
      for(const ph of [0,0.3]){const v=(u-ph)/0.7;if(v<0||v>=1)continue;g.globalAlpha=0.65*(1-v)*(1-v);g.lineWidth=1.8-v;g.strokeStyle=f.col.accent;g.beginPath();g.arc(it.x,it.y,F.R+3+v*18,0,FL_TAU);g.stroke();}}
    g.globalAlpha=1;}
});
let flCoarse=null;
function flHit(cv,x,y){
  const F=cv&&cv._fl;if(!F||!Number.isFinite(x)||!Number.isFinite(y))return null;
  if(flCoarse==null)try{flCoarse=!!(window.matchMedia&&matchMedia('(pointer: coarse)').matches);}catch(e){flCoarse=false;}
  const rr=F.R+(flCoarse?10:4);let best=null,bd=rr*rr;for(const it of F.items){const d=(it.x-x)**2+(it.y-y)**2;if(d<=bd){bd=d;best=it;}}return best;
}
MAP_TIP.push(ctx=>{
  if(ctx.kind!=='main')return null;const it=flOn()?flHit(ctx.cv,ctx.x,ctx.y):null;if(ctx.cv)ctx.cv.classList.toggle('fl-hot',!!it);if(!it)return null;
  const s=flByKey(it.key);if(!s)return null;const t=flNow(),st=flState(s,t);
  return {head:flLabel(s)+(s.sea>=0?' · '+cap1(FL_SEAS[s.sea]):''),sub:`${s.ds?'Deep-sea find · '+DS_BAND_N[s.bd]:'Fleeting find'} · gone in ${fmtDur(s.e-t)} · ${st.taken} of 5 places taken${st.way.length?`, ${st.way.length} on the way`:''} · ${flFxShort(flKindOf(s))}`};
});
MAP_CLICK.push(ctx=>{
  if(ctx.kind!=='main')return false;const it=flOn()?flHit(ctx.cv,ctx.x,ctx.y):null;
  if(!it){if(S.flSel)S.flSel=null;return false;}
  S.flSel=it.key;S.mapSel=null;S.mapCell=null;S.mapTarget=null;S.mapClaim=null;S.mapSite=null;S.warMsg='';S.nwsOpen=null;S.trSel=null;setTimeout(flReveal,0);return true;
});
function flReveal(){const c=document.querySelector('#map-panel .fl-card');if(!c||window.innerWidth>1100)return;const r=c.getBoundingClientRect();if(r.top>window.innerHeight*0.7||r.bottom<60)window.scrollBy({top:r.top-window.innerHeight*0.4,behavior:mfxRM()?'auto':'smooth'});}
/* the side panel: what it is, the time left, who has claimed it, its bonus, the journey, the cost and a Send button */
function flIconSVG(s,cls){
  if(s.sea>=0){const P=[['M-1.6 4.8V1.4','M-1.6-.6c-2.6-1.2-3.2-3.6-1.6-5.4 1.8 1 2.4 3.4 1.6 5.4zM.6 0c.6-2.6 2.8-3.8 4.8-3-.4 2.2-2.6 3.4-4.8 3z'],
      ['','M0-2.9a2.9 2.9 0 1 0 0 5.8 2.9 2.9 0 1 0 0-5.8zM0-5.9v-1.3M0 5.9v1.3M-5.9 0h-1.3M5.9 0h1.3M-4.2-4.2l-.9-.9M4.2 4.2l.9.9M-4.2 4.2l-.9.9M4.2-4.2l.9-.9'],
      ['M0-5v10.4','M0-5.4c4.2 3.6 4.2 7.2 0 10.8-4.2-3.6-4.2-7.2 0-10.8z'],
      ['M0-5.4v10.8M-4.7-2.7l9.4 5.4M-4.7 2.7l9.4-5.4','']][s.sea];
    return `<svg class="${cls||'fl-svg'} fl-s${s.sea}" width="18" height="18" viewBox="-8 -8 16 16" aria-hidden="true">${P[1]?`<path d="${P[1]}" class="fl-sf"/>`:''}${P[0]?`<path d="${P[0]}" class="fl-ss"/>`:''}</svg>`;}
  return `<svg class="${cls||'fl-svg'}" width="18" height="18" viewBox="-8 -8 16 16" aria-hidden="true"><path d="M-2.6 6.4V-6.4" class="fl-pole"/><path d="M-2.1-6.4 5.8-3.5-2.1-.6z" class="fl-flag"/></svg>`;
}
function flCard(s){
  const n=S.nation,t=flNow(),K=flKindOf(s),st=flState(s,t),P=flPlan(n,s,t),me=myId(),left=s.e-t;
  const who=st.got.map(e=>(e.id===me?'you':nameOf(e.id))+(e.first?' (first)':''));
  const fx=K.fx.filter(([q])=>q!=='rp'||typeof btRP==='function').map(([q,v,mode,h])=>`${esc(flFxText(q,v))}, ${flFxRule(mode,h)}`).join('<br>');
  const row=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  return `<section class="fl-card" aria-labelledby="fl-card-h"><p class="nws-eb fl-eb">${flIconSVG(s)}<span>Fleeting find${s.sea>=0?' · '+FL_SEAS[s.sea]:''}</span>${st.mine?'<span class="chip you">Claimed</span>':st.going?'<span class="chip you">On the way</span>':''}</p>
    <h2 class="mp-h" id="fl-card-h" tabindex="-1">${esc(K.n)}</h2><p class="muted">${esc(cap1(K.d))}, ${esc(placePhrase(s.c))}.${s.wx?` Brought ashore by ${esc(s.wx)}.`:''}</p>
    <div class="fl-time"><span class="bar fl-tbar${left<FL_H?' warn':''}"><i style="width:${(clamp(left/s.L,0,1)*100).toFixed(1)}%"></i></span><span class="hint">Gone in <b>${fmtDur(left)}</b>, at ${fmtTime(s.e)}. It turned up ${fmtDur(t-s.b)} ago.</span></div>
    <dl class="mp-dl">${row('Places',`${st.taken} of 5 taken${who.length?': '+esc(list(who)):''}${st.way.length?`<br><span class="hint">${st.way.length} ${st.way.length===1?'party':'parties'} on the way</span>`:''}`)}
    ${row('Bonus',fx)}${P.owner?row('Held by',esc(P.owner.n.name)+' <span class="hint">(−2 goodwill to visit)</span>'):''}
    ${P.d!=null?row('Distance',`${P.d} ${P.d===1?'hex':'hexes'}${P.d>P.rg?', out of reach':''}`)+row('Journey',fmtDur(P.mins*60000))+row('Cost',esc(costText(P.cost)))+row('Your roll',`d20 ${P.mod>=0?'+':'−'} ${Math.abs(P.mod)}`):''}</dl>
    ${P.why?`<p class="hint" style="margin-top:10px">${esc(P.why)}</p>`:P.ahead?`<p class="hint" style="margin-top:10px">As things stand, ${P.ahead} ${P.ahead===1?'party gets':'parties get'} there before yours${P.ahead>=FL_PLACES?': you would find it picked clean':''}.</p>`:''}${P.why?'':xphHint(flHold(n,s,P).length)}
    <div class="row" style="margin-top:12px">${P.why?'':`<button class="btn" data-act="fl-send" data-k="${esc(s.key)}">Send a party</button>`}<button class="btn ghost" data-act="go" data-v="explore">Expeditions</button><button class="btn ghost" data-act="fl-close">Close</button></div></section>`;
}
MAP_PANEL_TOP.push(()=>{
  if(!S.flSel)return '';if(S.nwsOpen||S.trSel){S.flSel=null;return '';}
  const s=flByKey(S.flSel);if(!s||s.e<=flNow()||!S.nation||cellOf(S.nation.loc)<0){S.flSel=null;return '';}return s.ds?dsCard(s):flCard(s);
});
/* the tile inspector: a fleeting find on the hex */
MAP_PANEL.push(ctx=>{
  const c=S.mapInspect;if(c==null||c<0||!S.nation||cellOf(S.nation.loc)<0)return '';const s=flAlive().find(q=>q.c===c)||dsAlive().find(q=>q.c===c);if(!s||S.flSel===s.key)return '';
  const st=flState(s);return `<p class="mp-note fl-note">${s.ds?dsIconSVG():flIconSVG(s)} <span><b>${s.ds?'Deep-sea find':'Fleeting find'}:</b> ${esc(flLabel(s))}, gone in ${fmtDur(s.e-flNow())}, ${st.taken} of 5 places taken. <button class="linkish small" data-act="fl-open" data-k="${esc(s.key)}">Details</button></span></p>`;
});
MAP_CONTROLS.push(()=>`<label class="mig-tog mfx-tog fl-tog" title="Temporary finds that last 4 to 72 hours. The first five parties to arrive claim each one."><input type="checkbox" data-flmap${flOn()?' checked':''}> Fleeting finds</label>`);
MAP_LEGEND.push(()=>flOn()?`<span class="lg" title="A temporary find: the ring is the time left, the dots below are the five places, filled as parties claim them"><svg class="lg-t" width="20" height="20" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="6.4" class="fl-lg-d"/><path d="M0-8.6A8.6 8.6 0 1 1-8.2 2.6" class="fl-lg-r"/><g transform="scale(.75)">${flIconSVG({sea:-1}).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</g></svg>Fleeting find</span><span class="lg" title="A treasure out at sea: a salvage ship from one of your Harbours reaches it; faint where your ships do not reach">${dsIconSVG('lg-t fl-svg')}Deep-sea find</span><span class="lg" title="Seasonal finds turn up only in their season: winter, spring, summer and autumn">${flIconSVG({sea:0},'lg-t fl-svg')}${flIconSVG({sea:3},'lg-t fl-svg')}Seasonal find</span>`:'');
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||el.dataset.flmap==null)return;setMapOpt('fleet',!!el.checked);});

/* ── the Expeditions page: the fleeting party's card and report, each live find in the list, the logbook's rows,
   and the small map's layer ── */
const FL_TSN=['Mishap','Slim pickings','A fair share','A rich haul','Legendary'];
/* the chance of each tier for a d20 plus mod (and 2 for arriving first), in whole percents, lowest tier first */
function flOdds(mod,first){const o=[0,0,0,0,0];for(let r=1;r<=20;r++)o[flTier({r,m:mod,first})]+=5;return o;}
function flRuns(mod,first){const out=[];for(let r=1;r<=20;r++){const k=flTier({r,m:mod,first}),l=out[out.length-1];if(l&&l[0]===k)l[1]++;else out.push([k,1]);}return out;}
function flOddsHTML(mod,first){
  const o=flOdds(mod,first),R=flRuns(mod,first),fair=o[2]+o[3]+o[4],I=[0,1,2,3,4].filter(i=>o[i]),words=I.map(i=>`${FL_TSN[i].replace(/^A /,'').toLowerCase()} ${o[i]}%`),short=I.map(i=>`${['mishap','slim','fair','rich','legendary'][i]} ${o[i]}`);
  return `<div class="xp-odds"><span class="xp-pct">${fair}%</span><span class="xp-bar" role="img" aria-label="${fair}% for a fair share or better${first?', arriving first':''}: ${words.join(', ')}">${R.map(([k,f])=>`<i class="xp-t${k}" style="flex-grow:${f}"></i>`).join('')}</span><span class="xp-pl">fair or better</span><span class="xp-ot" aria-hidden="true">${short.join(' · ')}${first?' · +2 for arriving first':''}</span></div>`;
}
const flSealed=()=>`<div class="xp-die xp-die-s">${flDie('?','')}<span class="xp-seal" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5zM12 14.5v2"/></svg></span></div>`;
/* a salvage ship's report (rep.ship) says so in its own words, under the Harbour Master's stamp, with its own heading id */
function flRepHTML(rep,rolling,more){
  const sh=!!(rep&&rep.ship),hid=sh?'xp-ds-h':'xp-fl-h',die=flDie(rolling?'…':rep&&rep.place>0?rep.r:null,rolling?'rolling':rep&&rep.place>0?(rep.r===20?'crit-hi':rep.r===1?'crit-lo':''):'');
  if(rolling||!rep)return `<div class="xp-rep"><div class="xp-st"><div class="xp-die xp-die-s">${die}</div><div class="xp-st-t"><p class="eyebrow xp-eb-s">The report</p><h2 class="xp-h" id="${hid}">Hearing the report</h2><p class="xp-lede">${sh?'The captain spreads a dripping chart across the harbour office desk…':'The party leader unrolls a very creased map…'}</p></div></div><div id="fl-result" aria-live="polite"></div></div>`;
  const K=FL_KINDS[rep.kind],nm=K?K.a:'the find',where=rep.c>=0?' '+placePhrase(rep.c):'',hh=hash(rep.key+'|'+rep.r);let head,body,tone,roll='',track='';
  if(rep.place===-1){head='Gone before they got there';tone='late';body=sh?DS_LATE[hh%DS_LATE.length]:FL_LATE[hh%FL_LATE.length];}
  else if(rep.place===0){head='Picked clean';tone='clean';body=(sh?DS_CLEAN[hh%DS_CLEAN.length]:FL_CLEAN[hh%FL_CLEAN.length]).replace('{K}',nm)+' The nation is a touch cheered by the outing.';}
  else{head=FL_TIERS[rep.tier][0];tone='t'+rep.tier;roll=`<p class="xp-rl">Rolled ${rep.r}${rep.m?` ${rep.m>0?'+':'−'} ${Math.abs(rep.m)}`:''}${rep.first?' + 2 for arriving first':''} = ${rep.eff}</p>`;
    body=`${sh?'Your salvage ship':'Your party'} reached ${nm+where}, ${rep.first?'the first of five to get there':'the '+FL_ORD[rep.place]+' of five'}. ${rep.tier===0?(sh?DS_MISHAP:FL_MISHAP):K?K.ok:''}`;
    track=xpTrack(flRuns(rep.m,rep.first),k=>'xp-t'+k,rep.r,rep.eff,k=>FL_TSN[k]);}
  return `<div class="xp-rep xp-o-${tone}"><p class="xp-stamp" aria-hidden="true"><b>${esc(head)}</b><span>${sh?'Harbour Master':'Society of Explorers'}</span></p>
    <div class="xp-st"><div class="xp-die xp-die-s">${die}</div><div class="xp-st-t"><p class="eyebrow xp-eb-s">The report</p><h2 class="xp-h" id="${hid}">${esc(head)}</h2>${roll}</div></div>
    <div id="fl-result" aria-live="polite">${track}<p class="xp-rb">${esc(body)}</p>${rep.notes.length?`<ul class="exp-notes">${rep.notes.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}
    <div class="xp-acts">${more?`<button class="btn" type="button" data-act="${sh?'ds-report':'fl-report'}">Next report</button>`:''}<button class="btn ghost" type="button" data-act="fl-done">Close the report</button></div></div></div>`;
}
/* the fleeting party's card: the report, arrived, on the way, resting or ready; and its one line for a phone, where
   the card itself shows only when there is something to hear */
function flPartyCard(n,t){
  const rg=flRange(n),hd=`<div class="xp-hd"><p class="eyebrow">Fleeting party</p>${xpPill(rg+'-hex reach')}</div>`,due=flDue(n,t);
  if((S.flRolling||S.flShow)&&!(S.flShow&&S.flShow.ship))return {html:`<section class="xp-card xp-party xp-wide" aria-labelledby="xp-fl-h">${hd}${flRepHTML(S.flShow,S.flRolling,due.length)}</section>`,line:''};
  const out=flOut(n,t),rd=flReady(n,t),L=flAlive(t),T=territory(),mi=T.byId[myId()],D=mi===undefined?null:flDist(T,mi),near=D?L.filter(s=>D[s.c]>=0&&D[s.c]<=rg).length:0;
  let eb,h,lede,acts='',bar='',idle=true,die=`<div class="xp-die xp-die-s">${flDie(null,'')}</div>`;
  if(due.length){const s=flByKey(due[0].k);eb='Arrived';h=`Your party has reached ${esc(s?flKindOf(s).a:'its find')}`;lede='A runner is on the way with the news.';acts=`<div class="xp-acts"><button class="btn" type="button" data-act="fl-report">Hear the report</button></div>`;idle=false;die=flSealed();}
  else if(out){const s=flByKey(out.k);eb='On the way';h=`Bound for ${esc(s?flKindOf(s).a:'a fleeting find')}`;die=flSealed();
    lede=`Arrives in <b data-live="exp" data-t="${out.a}">${fmtDur(out.a-t)}</b>. The die is already cast; you learn the result when they get there.`;
    bar=`<span class="bar exp-bar"><i data-live="expbar" data-s="${out.s}" data-d="${out.a}" style="width:${clamp((t-out.s)/(out.a-out.s)*100,0,100).toFixed(1)}%"></i></span>`;}
  else if(rd){eb='Resting';h='Back at camp';lede=`The next party can set out in <b data-live="exp" data-t="${rd}">${fmtDur(rd-t)}</b>.`;}
  else{eb='Ready';h='A party is packed and waiting';const k=L.length,fw=k===1?'find is':'finds are';
    lede=!k?'Nothing fleeting is about just now. Something new turns up every few hours.':near?`${k} fleeting ${fw} about, ${near} within your parties’ reach. They are in the list below.`:`${k} fleeting ${fw} about, all beyond your reach for now. Something new turns up every few hours, and the bell tells you when one turns up within reach.`;}
  const line=`<b>Fleeting party:</b> ${esc(eb.toLowerCase())}${near?`, ${near} ${near===1?'find':'finds'} in reach`:''}. <button type="button" class="linkish small" data-act="xp-f" data-v="fl">Fleeting finds</button>`;
  return {html:`<section class="xp-card xp-party${idle?' xp-idle':''}" aria-labelledby="xp-fl-h">${hd}<div class="xp-st">${die}<div class="xp-st-t"><p class="eyebrow xp-eb-a">${eb}</p><h2 class="xp-h" id="xp-fl-h">${h}</h2></div></div><p class="xp-lede">${lede}</p>${bar}${acts}
    <div class="xp-pills xp-foot">${xpPill('Travels separately from your expedition')}${xpPill('The first five to arrive share it')}</div></section>`,line};
}
/* one live find in the list: its time left as a ring, its places, the odds of a fair share, its bonus and the cost */
function flItemHTML(s,P,n,t){
  const st=flState(s,t),K=flKindOf(s),left=s.e-t,why=P.why||'',far=/^Out of reach/.test(why),lack=/^You need/.test(why),busy=/^Your party is still out|^Your last party is resting|^Both your parties/.test(why),id='f'+s.key,me=myId();
  const tmr=`<span class="xp-tmr${left<FL_H?' warn':''}" aria-hidden="true"><svg viewBox="0 0 48 48"><circle class="xp-tm-t" cx="24" cy="24" r="20"/><circle class="xp-tm-a" cx="24" cy="24" r="20" pathLength="100" stroke-dasharray="${(clamp(left/s.L,0.03,1)*100).toFixed(1)} 100" transform="rotate(-90 24 24)"/></svg>${flIconSVG(s,'fl-svg xp-tm-i')}</span>`;
  const go=!why?`<button class="linkish small" type="button" data-act="fl-map" data-k="${esc(s.key)}">Map</button><button class="btn" type="button" data-act="fl-send" data-k="${esc(s.key)}">Send</button>`
    :`${busy?'':xpPill(esc(far?`Out of reach: your parties go ${P.rg} hexes`:why),far||lack||/^Picked|vanishes|gone/.test(why)?'warn':'')}${lack?`<button class="linkish small" type="button" data-act="gb-market">Buy at the market</button>`:''}<button class="linkish small" type="button" data-act="fl-map" data-k="${esc(s.key)}">Map</button>`;
  const pips=`<span class="xp-pips" aria-hidden="true">${[0,1,2,3,4].map(i=>{const e=st.got[i];return `<i class="${e?(e.id===me?'me':'on'):''}"></i>`;}).join('')}</span><span class="xp-pl2">${st.taken} of ${FL_PLACES} places taken${st.way.length?`, ${st.way.length} on the way`:''}</span>`;
  const odds=!far&&!st.full&&!st.mine&&!st.going&&P.d!=null&&left>0?flOddsHTML(P.mod,P.ahead===0):'';
  const fx=(K.fx||[]).filter(([q])=>q!=='rp'||typeof btRP==='function').map(([q,v,mode,h])=>`<span class="xp-pill rew" title="${esc(flFxRule(mode,h))}">${esc(flFxText(q,v))}</span>`).join('');
  const cost=P.cost?RES.filter(r=>P.cost[r]).map(r=>`<span>${resIco(r,'s')}${P.cost[r]} ${esc(resName(r))}</span>`).join(''):'';
  const ahead=!why&&P.ahead?xpPill(`${P.ahead} ${P.ahead===1?'party gets':'parties get'} there before yours`,P.ahead>=FL_PLACES?'warn':''):'';
  return `<li class="xp-item xp-fl${far?' xp-far':''}${st.mine?' mine':''}${S.xpSel===id?' is-sel':''}" id="${xpItemId(id)}" tabindex="-1">${tmr}<div class="xp-ib">
    <div class="xp-it"><div class="xp-tt"><h3>${esc(K.n)}${s.sea>=0?' '+xpPill(esc(cap1(FL_SEAS[s.sea])),'sm'):''}${st.mine?' '+xpPill('Claimed','rew sm'):st.going?' '+xpPill('On the way','rew sm'):''}</h3><p class="xp-meta">${esc(cap1(terrName(s.c).toLowerCase()))} on ${esc(landName(s.c))}${P.d!=null?` · ${P.d} ${P.d===1?'hex':'hexes'}`:''} · <span class="xp-nw${left<FL_H?' xp-soon':''}">gone in <b data-live="exp" data-t="${s.e}">${fmtDur(left)}</b></span></p></div><div class="xp-go">${go}</div></div>
    ${odds}<div class="xp-rw"><span class="xp-places">${pips}</span>${fx}${ahead}<span class="xp-cost">${cost}</span></div></div></li>`;
}
/* every live find, split by reach (the ones out of reach are folded away on the page) */
function flDestList(n,t){const L=flAlive(t),near=[],far=[];for(const s of L){const P=flPlan(n,s,t);(P.d!=null&&P.d>P.rg?far:near).push(flItemHTML(s,P,n,t));}return {near,far,count:L.length};}
/* the logbook's rows for the nation's parties: {t, o (the outcome), c (its colour), txt} */
function flLogRows(n,t){
  const C=flClaims(),me=myId();
  return ((n&&n.fl)||[]).filter(e=>e&&e.a<=t).map(e=>{const s=flByKey(e.k),K=s?flKindOf(s):FL_KINDS[e.kd],q=s&&C.by.get(s.key)&&C.by.get(s.key).list.find(x=>x.id===me&&x.a===e.a),pl=q?q.place:e.p,tr=q?q.tier:(e.q||0),sh=e.hb!=null;
    return {t:e.a,o:!e.h?'Report waiting':pl>0?FL_TIERS[tr][0]:pl===0?'Picked clean':pl===-1?'Too late':sh?'Salvage ship':'Fleeting party',c:!e.h?'wait':pl>0?'t'+tr:'clean',txt:(K?K.n:sh?'A deep-sea find':'A fleeting find')+(pl>0?`, ${FL_ORD[pl]} of five to arrive`:'')+(sh?', by salvage ship':'')};});
}
/* the Expeditions page's small map (a mini map marked data-xp): how far an expedition and a fleeting party can go, as
   dashed lines round your land; each rumour by its kind (faint out of reach); the discoveries; the fleeting finds with
   the time they have left as a ring. A click on a marker finds it in the list (cv._xp holds where each was drawn). */
function xpMapDraw(M){
  const n=S.nation,T=territory(),mi=T.byId[myId()];if(!n||mi===undefined||!M.scr)return;
  const g=M.g,col=M.col,dk=rlfDark(col),D=flDist(T,mi),rg=expRange(n),frg=flRange(n),R=discoveries(),t=flNow(),sel=S.xpSel,items=[];
  g.save();g.setTransform(M.dpr*M.s,0,0,M.dpr*M.s,M.dpr*M.ox,M.dpr*M.oy);g.lineCap='round';
  const ring=(r,dash,style,lw)=>{const cells=[];for(let c=0;c<MAP.N;c++){if(D[c]!==r)continue;const x=MAP.cx[c],y=MAP.cy[c];if(x<M.x0||x>M.x1||y<M.y0||y>M.y1)continue;cells.push(c);}
    if(!cells.length)return;g.beginPath();edgeList(g,cells,(i,j)=>j>=0&&D[j]===r+1);g.setLineDash(dash.map(v=>v/M.s));g.strokeStyle=style;g.lineWidth=lw/M.s;g.stroke();};
  ring(frg,[1.5,4.5],col.stamp,1.8);ring(rg,[6,4],col.accent,2.2);g.setLineDash([]);g.restore();
  const selRing=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,FL_TAU);g.lineWidth=2.6;g.strokeStyle=col.accent;g.stroke();};
  SITES.forEach((st,si)=>{const [x,y]=M.scr(st.c);if(M.off(x,y))return;
    if(R.has(si)){g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?3:7.2;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}g.closePath();g.fillStyle=col.stamp;g.fill();g.lineWidth=1.4;g.strokeStyle=col.sheet;g.stroke();if(sel==='d'+si)selRing(x,y,13);items.push({x,y,id:'d'+si});return;}
    if(st.lost){if(!xpSeen(si,n))return;const far=!(D[st.c]>=0&&D[st.c]<=rg);g.globalAlpha=far?0.5:1;xpDiamond(g,x,y,10,col,st.k,true);g.globalAlpha=1;if(sel==='s'+si)selRing(x,y,18);items.push({x,y,id:'s'+si});return;}
    const far=!(D[st.c]>=0&&D[st.c]<=rg);g.globalAlpha=far?0.45:1;
    g.beginPath();g.arc(x,y,11,0,FL_TAU);g.fillStyle=col.sheet;g.fill();g.lineWidth=1.5;g.strokeStyle=col.ink;g.stroke();
    g.save();g.translate(x,y);g.scale(0.58,0.58);g.translate(-12,-12);g.lineWidth=2.6;g.lineCap='round';g.lineJoin='round';g.strokeStyle=col.ink;g.stroke(xpPath(st.k));g.restore();g.globalAlpha=1;
    if(sel==='s'+si)selRing(x,y,17);items.push({x,y,id:'s'+si});});
  for(const s of flAlive(t)){const [x,y]=M.scr(s.c);if(M.off(x,y))continue;const left=clamp((s.e-t)/s.L,0,1),far=!(D[s.c]>=0&&D[s.c]<=frg);g.globalAlpha=far?0.5:1;
    g.beginPath();g.arc(x,y,9.5,0,FL_TAU);g.fillStyle=col.sheet;g.fill();g.lineWidth=2.6;g.strokeStyle=col.coast;g.stroke();
    g.beginPath();g.arc(x,y,9.5,-Math.PI/2,-Math.PI/2+FL_TAU*Math.max(0.03,left));g.strokeStyle=s.e-t<FL_H?col.down:col.accent;g.stroke();
    if(s.sea>=0){g.save();g.translate(x,y);const k=7/8.4;g.scale(k,k);seaIcon(g,0,0,s.sea,col,dk);g.restore();}else flPennant(g,x,y,7.5,col,dk);
    g.globalAlpha=1;if(sel==='f'+s.key)selRing(x,y,16);items.push({x,y,id:'f'+s.key});}
  dsXpMap(M,items,sel,t);
  if(M.first)M.cv._xp=items;
}
MAP_LAYERS.push({stage:'top',kinds:['mini'],draw:M=>{if(M.cv&&M.cv.dataset&&M.cv.dataset.xp)xpMapDraw(M);}});
/* a click on the small map: the nearest marker within 18 px, found in the list (or the register); false if none */
function xpMapClick(cv,e){
  const L=cv._xp;if(!L||!L.length)return false;const [x,y]=mapPos(cv,e);let b=null,bd=18*18;
  for(const it of L){const d=(it.x-x)**2+(it.y-y)**2;if(d<bd){bd=d;b=it;}}if(!b)return false;
  const k=b.id[0];S.xpSel=b.id;
  if(k==='d'){S.xpTab='reg';S.xpReg='all';S.xpRegAll=true;}
  else{S.xpTab='next';S.xpNear=false;if(k==='s'){if(S.xpF==='fl'||S.xpF==='ds')S.xpF='all';S.xpMore=true;}else if(k==='g'){if(S.xpF!=='all'&&S.xpF!=='ds')S.xpF='all';S.dsFar=true;}else{if(S.xpF==='rum'||S.xpF==='ds')S.xpF='all';S.xpFar=true;}}
  render();redrawMaps();
  requestAnimationFrame(()=>{const el=document.getElementById(xpItemId(b.id));
    if(!el){if(k==='s'){const si=+b.id.slice(1);if(SITES[si]){centerMain(SITES[si].c,NEAR_Z+1);S.mapSite=si;S.mapSel=null;S.mapCell=null;S.mapTarget=null;go('map');}}return;}
    el.scrollIntoView({block:'nearest',behavior:mfxRM()?'auto':'smooth'});try{el.focus({preventScroll:true});}catch(err){}});
  return true;
}
/* n.xb (the shared word of where an expedition is and when it gets back) goes with the expedition */
COMMIT_HOOKS.push((n)=>{if(!n)return [];const L=[n.exp,n.exp2,n.exp3].filter(Boolean).map(e=>({s:e.s,t:e.t1}));if(L.length)n.xb=L;else delete n.xb;return [];});

function flAgo(t0){const d=flNow()-t0;return d<45e3?'just now':d<FL_H?Math.max(1,Math.round(d/60000))+' min ago':d<DAY?Math.round(d/FL_H)+' h ago':fmtDate(t0);}
/* ── the Nation page: each fading bonus as a bar that drains ── */
function flFadeHTML(id,n,t,mine){
  const L=flBonusList(id,n,t).sort((a,b)=>a.end-b.end),out=mine?flOut(n,t):null;if(!L.length&&!out)return '';
  const RW=flRaw(L),capped=[...new Set([RW.land,RW.deep].flatMap(o=>Object.keys(o).filter(k=>o[k]>FL_CAP[k]+1e-9)))];
  const rows=L.map(b=>{const K=FL_KINDS[b.kind];return `<li class="fl-b"><span class="fl-bn"><b data-live="flv" data-st="${b.stat}" data-v0="${b.v0}" data-a="${b.a}" data-m="${b.mode}" data-h="${b.h}">${esc(flFxText(b.stat,b.v))}</b> <span class="hint">${esc(K?K.n:'')}${b.deep?', deep sea':''}${b.clean?', a consolation':''}</span></span>
    <span class="bar fl-bar"><i data-live="flbar" data-a="${b.a}" data-m="${b.mode}" data-h="${b.h}" style="width:${(b.f*100).toFixed(1)}%"></i></span><span class="hint fl-bt">${flFxRule(b.mode,b.h)} · gone in <span data-live="exp" data-t="${b.end}">${fmtDur(b.end-t)}</span></span></li>`;}).join('');
  const s0=out&&flByKey(out.k);
  return `<section class="section fl-fade"><h2 class="h2">Fading bonuses</h2><p class="muted">${mine?'From the fleeting finds your parties and salvage ships claimed.':'From fleeting finds.'} Each starts strong and fades to nothing. They stack, up to a cap, and the deep sea’s finds have caps of their own.</p>
    ${rows?`<ul class="fl-bars">${rows}</ul>`:''}${capped.length?`<p class="hint">At a cap: ${esc(list(capped.map(k=>flFxText(k,FL_CAP[k]))))}.</p>`:''}
    ${s0?`<p class="hint">A party is on its way to ${esc(flKindOf(s0).a)}, arriving in ${fmtDur(out.a-t)}.</p>`:''}${mine?'<p style="margin-top:10px"><button class="linkish small" data-act="go" data-v="explore">Fleeting finds on the Expeditions page →</button></p>':''}</section>`;
}
NATION_SECTIONS.push(nvTag('overview',(x,now)=>x&&x.me?flFadeHTML(myId(),S.nation,flNow(),true):''));
vsAdd('fl',(x,now)=>{if(!x||x.npc||!x.n)return '';const tot=flTotals(flBonusList(x.id,x.n,flNow())),k=Object.keys(tot);if(!k.length)return '';
  return `<section class="fl-visit"><p class="eyebrow">Fading bonuses</p><p>${esc(list(k.map(q=>flFxText(q,tot[q]))))}, from fleeting finds.</p></section>`;});
/* the bars drain while the page is open */
function flTick(){
  const t=flNow();
  document.querySelectorAll('[data-live="flbar"]').forEach(el=>{el.style.width=(flDecay(t-(+el.dataset.a),el.dataset.m,+el.dataset.h)*100).toFixed(1)+'%';});
  document.querySelectorAll('[data-live="flv"]').forEach(el=>{el.textContent=flFxText(el.dataset.st,(+el.dataset.v0)*flDecay(t-(+el.dataset.a),el.dataset.m,+el.dataset.h));});
  if(S.view==='explore'&&S.nation&&!S.flRolling&&!document.hidden){const n=S.nation,sig=flAlive(t).map(s=>s.key).join(',')+'|'+(flOut(n,t)?1:0)+flDue(n,t).length+(flReady(n,t)?1:0)+'|'+dsSig(n,t);
    if(flTick.sig&&sig!==flTick.sig){const ae=document.activeElement;if(!(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)))render();}flTick.sig=sig;}
}
setInterval(flTick,15000);

/* ── the bell: your party arriving, a find you claimed being picked clean, a bonus nearly gone, and new finds in reach
   (at most one in each eight hours) ── */
function flAt(mode,h,f){return (mode==='l'?(1-f)*h:-h*Math.log2(f*15/16+1/16))*FL_H;}
function flRvReady(){try{return typeof RIVERS!=='function'||RIVERS()!==null;}catch(e){return true;}}
let flNM={k:'',v:[]};
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||cellOf(n.loc)<0)return [];const t=flNow(),C=flClaims(),me=myId(),out=[],KL='Society of Explorers';
  for(const p of n.fl||[]){if(p.a>t||t-p.a>3*DAY)continue;const s=flByKey(p.k),K=s?flKindOf(s):FL_KINDS[p.kd],sh=p.hb!=null;out.push({t:p.a,k:'fleet',kl:sh?'Harbour Master':KL,txt:`${sh?'Your salvage ship':'Your party'} has reached ${K?K.a:'its find'}${s?' '+placePhrase(s.c):''}.${p.h?'':' Hear the report.'}`,go:'explore'});}
  for(const e of C.mine.get(me)||[]){if(e.place<1)continue;const by=C.by.get(e.site.key),K=flKindOf(e.site);
    if(by&&by.filled&&by.filled>e.a&&by.filled<=t&&t-by.filled<3*DAY)out.push({t:by.filled,k:'fleet',kl:KL,txt:`${cap1(K.a)} that you claimed has been picked clean: all five places are taken.`,go:'explore'});
    const [st,v,mode,h]=K.fx[0],tt=e.a+flAt(mode,h,0.15);if(tt<=t&&t-tt<2*DAY)out.push({t:tt,k:'fleet',kl:KL,txt:`The bonus from ${K.a} has nearly faded: ${flFxText(st,v*FL_TIERS[e.tier][1]*(K.ds?dsMult(e.hm,e.place):1)*0.15)} left.`,go:'nation'});}
  const k=Math.floor(t/600000)+'|'+me,T=territory();
  if((flNM.k!==k||flNM.T!==T)&&flRvReady()){const mi=T.byId[me];let v=[];
    if(mi!==undefined){const D=flDist(T,mi),rg=flRange(n),blk=new Set();
      for(const s of flSpawns(t-DAY,t)){const b=Math.floor(s.b/(8*FL_H)),d=D[s.c];if(blk.has(b)||d<0||d>rg||s.b<(n.founded||0))continue;blk.add(b);const K=flKindOf(s);
        v.push({t:s.b,k:'fleet',kl:KL,txt:`${cap1(K.a)} has turned up ${placePhrase(s.c)}, ${d} ${d===1?'hex':'hexes'} from your land, for about ${Math.max(4,Math.round(s.L/FL_H))} hours.`,go:'explore'});}}
    flNM={k,v,T};}
  return out.concat(flNM.v);
});
/* ── the Daily Dispatch: notable finds, seasonal fairs, and finds picked clean within the hour ── */
function flNear(c){try{let best=null,bd=8;for(const ct of cityState(territory()).all){if(!ct.active)continue;const d=hexDist(ct.c,c);if(d<bd){bd=d;best=ct;}}if(best)return bd<=1?'at '+best.nm:'near '+best.nm;}catch(e){}return placePhrase(c);}
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id))return [];const from=+ctx.from||0,to=Math.min(+ctx.to||0,flNow());if(!(to>from)||to-from>3*DAY)return [];
  const out=[];let L=[];try{L=flSpawns(from,to);}catch(e){return [];}
  for(const s of L){const K=flKindOf(s),w=K.nw+(s.wx?1:0);if(w<5)continue;const hrs=Math.max(4,Math.round(s.L/FL_H));
    out.push({t:s.b,sec:s.sea>=0?'society':w>=7?'world':'society',h:cap1(K.h.replace('{P}',flNear(s.c))),b:`${cap1(K.d)}, ${placePhrase(s.c)}.${s.wx?` ${s.wx} brought it in.`:''} It should be there for about ${hrs} hours, and the first five parties to arrive may claim it.`,who:[],w:Math.min(8,w-1),k:'fl:'+s.key});}
  for(const C of flClaims().by.values()){if(!C.filled||C.filled<from||C.filled>to||C.filled-C.site.b>FL_H)continue;const K=flKindOf(C.site),W=C.list.filter(e=>e.place>0);
    out.push({t:C.filled,sec:'society',h:`${K.n} picked clean in ${fmtDur(C.filled-C.site.b)}`,b:`${cap1(K.a)} ${flNear(C.site.c)} lasted under an hour before ${list(W.map(e=>nameOf(e.id)))} had taken every place. Latecomers were offered a leaflet.`,who:W.map(e=>e.id),w:6,k:'flc:'+C.site.key});}
  return out.sort((a,b)=>b.w-a.w||a.t-b.t).slice(0,5);
});
/* ── the Region page's happenings ── */
HAP_SOURCES.push((x,now)=>{if(!x||x.npc)return [];const t=flNow(),E=flClaims().mine.get(x.me?myId():x.id)||[];
  return E.filter(e=>e.place>0&&e.a<=t&&t-e.a<3*DAY).map(e=>({t:e.a,txt:`${nationLink(x.id,x.n.name,x.me)} claimed ${esc(flKindOf(e.site).a)} ${esc(placePhrase(e.site.c))}${e.first?', first to arrive':''}.`}));});
/* ── How to play ── */
HELP_EXT.push({k:'fleeting',t:'Fleeting finds',body:n=>`<p>Every region has <b>fleeting finds</b> turning up and vanishing all the time: a shipwreck washed ashore, a meteorite fall, a wandering herd, a travelling circus, a stranded whale and two dozen more. Four to eight are about at once. Each lasts <b>4 to 72 hours</b>, and something new turns up every few hours. Every player in the region sees the same finds in the same places. About a third are <b>seasonal</b> and turn up only in their season, which follows the real calendar: ice-fishing derbies, aurora nights and snowed-in villages in winter; blossom festivals, salmon runs${typeof RIVERS==='function'?' (on the rivers)':''} and migrating birds in spring; regattas, heatwave oases and midsummer fairs in summer; harvest fairs, mushroom gluts and migrating geese in autumn. A storm over the coast may wash a ship ashore.</p>
<p><b>Sending a party.</b> Pick a find on the map or on the Expeditions page. A party costs ${esc(costText(flCost(0)))} plus a little more with distance (${esc(costText(flCost(40)))} at 40 hexes), travels <b>10 to 90 minutes</b> depending on distance, and reaches ${n?flRange(n):EXP_RANGE+10} hexes from your land (your expedition range plus 10). One fleeting party travels at a time, separately from your expedition, and the next can leave <b>30 minutes</b> after it arrives. A find on another nation’s land costs <b>2 goodwill</b> with it to visit.</p>
<p><b>First five.</b> Each find has <b>five places</b>. The first five parties to arrive claim them, by arrival time (ties go by nation). A sixth finds it picked clean and gets only a consolation, <b>+1 happiness</b> fading over 12 hours. A party that arrives after the find has gone gets nothing. Each nation may claim a find once.</p>
<p><b>The roll.</b> On arrival your party rolls a d20 plus science, education, the navy for coastal finds, mountain troops in the hills, a genius in the cabinet and the Oracle, minus 1 on foreign soil, minus 1 or 2 for fog, dust, a storm or a blizzard over the site when it arrives. Arriving first adds 2. A natural 1 is a mishap (a third of the bonus); 7 or less is slim pickings (60%); 8 to 13 a fair share (the full bonus); 14 to 18 a rich haul (135%); 19 or more, or a natural 20, a legendary haul (170%), which can bring a souvenir home for the Museum.</p>
<p><b>Fading bonuses.</b> Each kind gives one or two bonuses that start strong and fade to nothing: some halve every few hours (a shipwreck’s +5 goods a day halves every 12 hours and is gone after 48), others fall in a straight line (a circus’s +4 happiness lasts 36 hours). They range from +25% food production at a harvest fair to +8% army strength from a wandering herd, +10% growth from a blossom festival and +5 science from a meteorite. Bonuses stack up to a cap: ${esc(list(['happy','tour','culture','sci'].map(k=>flFxText(k,FL_CAP[k]))))}; ${esc(list(['army','growth','prosper','foodPct'].map(k=>flFxText(k,FL_CAP[k]))))}; and ${esc(list(['food','goods'].map(k=>flFxText(k,FL_CAP[k]))))}. Resources go to your stockpile; army, prosperity and growth act through the economy; happiness, tourism, culture and science count wherever figures are worked out from them (the Statistics page, Museum visitors, expedition rolls), but never change your census scores. The Nation page shows each bonus draining.</p>`});

/* ── the Museum: souvenirs of finds that were there one day and gone the next ── */
UNLOCKS['t-wayfarer']={k:'title',n:'the Wayfarer',src:'set'};
const flHas=(n,f)=>Array.isArray(n&&n.fl)&&n.fl.some(e=>e&&f(e));
const flLeg=kd=>colF(n=>flHas(n,e=>e.kd===kd&&e.p>0&&e.q===4));
{const s={id:'fleeting',n:'Fleeting Finds',d:'Souvenirs of things that were there one day and gone the next, brought home by parties who got there in time.',u:['t-wayfarer'],fx:{tour:1},items:[
  ['fl-pennant','The First Pennant','flag','#C0392B','c','Planted at the first fleeting find your nation ever claimed. It has been washed twice and ironed once.','Claim a place at any fleeting find.',colF(n=>flHas(n,e=>e.p>0))],
  ['fl-lantern','The Early Bird’s Lantern','lamp','#D4A52A','u','Carried by the party that got there first, before dawn, and before anyone else had found their boots.','Be first to arrive at a fleeting find.',colF(n=>flHas(n,e=>e.p===1))],
  ['fl-hamper','The Consolation Hamper','case','#9C6B3F','u','Packed for a find that turned out to be picked clean. The sandwiches were excellent, by all accounts.','Arrive sixth.',colF(n=>flHas(n,e=>e.p===0))],
  ['fl-compass','The Gilded Compass','compass','#B8862B','r','Presented to a party leader after a legendary haul. It points north, mostly, and to glory, occasionally.','A legendary haul at any fleeting find.',colF(n=>flHas(n,e=>e.p>0&&e.q===4))],
  ['fl-meteorite','A Slice of Meteorite','rock','#6F6A75','r','Cut from a fallen star and polished until the scientists could see their reflections arguing.','A legendary haul at a meteorite fall.',flLeg('meteor')],
  ['fl-barnacle','The Whale’s Barnacle','shell','#5E8CA8','r','Left behind by a whale your nation refloated. The whale has not written, but we like to think it would.','A legendary haul at a stranded whale.',flLeg('whale')],
  ['fl-nugget','A Nugget the Size of a Thumb','ingot','#E4B83C','r','The pride of a gold rush that lasted a day and a half. The thumb has been measured; it was a large thumb.','A legendary haul at a gold rush creek.',flLeg('gold')],
  ['fl-bugle','The Ringmaster’s Bugle','bugle','#B3302A','r','Given by a travelling circus as it left town. Played once, to general alarm.','A legendary haul at a travelling circus.',flLeg('circus')],
  ['fl-bottle','A Ship in a Bottle','bottle','#2F5DA8','r','A model of the very ship that came ashore in the storm, made by a sailor with time on his hands.','A legendary haul at a shipwreck.',flLeg('wreck')],
  ['fl-rosette','The Four Seasons Rosette','badge','#3E9B5C','l','Awarded for claiming a seasonal find in all four seasons within twelve months. Its ribbons are spring, summer, autumn and winter, in that order, for once.','Claim a seasonal find in each of the four seasons within twelve months.',{f:(n,X)=>flsCount(n,X)>=4,p:(n,X)=>[flsCount(n,X),4]}]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,nm,g,c,r,l,h,q])=>{const a={id,set:s.id,n:nm,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}

/* ── clicks ── */
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-act^="fl-"]');if(!el)return;const a=el.dataset.act,k=el.dataset.k;
  if(a==='fl-send'){flSend(k);return;}
  if(a==='fl-report'){S.flShow=null;flHear();return;}
  if(a==='fl-close'){S.flSel=null;updateMapPanel();redrawMaps();return;}
  if(a==='fl-done'){S.flShow=null;render();redrawMaps();return;}
  if(a==='fl-open'){S.flSel=k;updateMapPanel();redrawMaps();const h=document.getElementById('fl-card-h');if(h)try{h.focus({preventScroll:true});}catch(err){}return;}
  if(a==='fl-map'){const s=flByKey(k);if(!s)return;centerMain(s.c,NEAR_Z);S.flSel=k;S.mapSel=null;S.mapCell=null;S.mapTarget=null;S.mapSite=null;S.nwsOpen=null;S.trSel=null;go('map');return;}
});
/* test hook: move the clock (and the weather's) or switch the bonuses off for a comparison */
function flDebug(o){o=o||{};if('t' in o){flClock=o.t;if(typeof seaDebug==='function')seaDebug({t:o.t});}if('off' in o){flOff0=!!o.off;econMemo.v=null;}if(o.clear){flMemo.clear();flCM={k:'',v:null};}
  return {clock:flClock,grid:FLG&&FLG.g[0]?FLG.g[0].ms:null,draw:flDrawN?flDrawMs/flDrawN:null,n:flDrawN};}


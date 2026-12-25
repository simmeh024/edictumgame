/* ───────── field digs: the museum's own expeditions, and two collections about the region's past ─────────
   A dig (n.dig: [{s: site, t0, t1, r: d20}]) sets out from the Museum's Field digs hall and comes back hours later
   with an artefact, or with nothing much. One at a time, or two with an Institute of Field Archaeology. What a dig
   finds goes into n.digF, and the collection's own rule (colF) puts it on display. Half of a collection brings 2
   land credits and the whole of it 7 more: counted from the artefacts held, like every other land credit. */
const DIG_SETS=['dg-fords','dg-tide'];
/* the first two collections everyone digs; after them, eight more come one at a time (a finished one makes way) */
const DIG_FIRST=DIG_SETS.slice();
const DIG_SITES=[
  {k:'barrows',set:'dg-fords',n:'the Barrow Fields',d:'grassy mounds where the first settlers of the region buried their chiefs, their dogs and, once, a bicycle',h:8,tier:1,cost:{food:15,timber:10}},
  {k:'island',set:'dg-fords',n:'the Congress Island',d:'the river island where the first nations of the region met, argued and left their picnic',h:14,tier:2,cost:{food:20,timber:15,goods:10}},
  {k:'caves',set:'dg-fords',n:'the Painted Caves',d:'caves above the old ford, painted with hunts, harvests and what may be the region’s first tax return',h:24,tier:3,cost:{food:25,timber:10,oil:15,goods:15}},
  {k:'sandbar',set:'dg-tide',n:'the Sandbar Wreck',d:'a trading ship of the drowned harbour league, half out of the sand at low tide',h:8,tier:1,cost:{food:15,oil:10}},
  {k:'pier',set:'dg-tide',n:'the Sunken Pier',d:'the stumps of a pier that once held the busiest market of the region, and still holds a few crabs',h:14,tier:2,cost:{food:20,oil:15,goods:10}},
  {k:'harbour',set:'dg-tide',n:'the Deep Harbour',d:'the drowned harbour itself, a whole quayside town under twenty metres of green water',h:24,tier:3,cost:{food:25,iron:15,oil:20,goods:15}}];
/* tier: the shortest dig that can find it (1, 2 or 3); longer digs find everything a shorter one can */
const DIG_ITEMS={
  'dg-fords':[
    ['df-beaker','The Ford Beaker','jar','#B5703A','c',1,'A clay beaker from the first farms of {R}, decorated with thumbprints. Nobody has yet found the thumb.'],
    ['df-dog','The Chieftain’s Dog Collar','ring','#8A6A3D','c',1,'Bronze, with a name stamped on it in a script nobody can read. Scholars agree the name was probably “Biscuit”.'],
    ['df-spear','The Boundary Spear','sceptre','#6E5A44','u',1,'Planted in a mound to mark where one tribe’s land ended. Its neighbours moved it eleven times.'],
    ['df-fishhook','The Hook of Contention','spoon','#7E8C8F','u',2,'The fish hook said to have started the quarrel over who owned the fish of the great river.'],
    ['df-law','The First Law of the Fords','tablet','#9C8C6A','r',2,'A tablet with the first law the nations of {R} ever agreed: share the river, and do not shout at the ferryman.'],
    ['df-picnic','The Congress Picnic Basket','case','#A8743C','u',2,'Woven willow, found on the Congress Island, with the remains of three hundred-year-old sandwiches inside.'],
    ['df-taxwall','The Painted Tax Return','scroll','#B5523A','r',3,'Copied from the cave wall: a hunter, three deer and a figure taking one of them away. The earliest tax in {R}.'],
    ['df-crown','The Antler Crown','crown','#C9A227','l',3,'Worn by the first elected chief of the fords, who was chosen for being the only one tall enough to wear it.']],
  'dg-tide':[
    ['dt-amphora','The League Amphora','bottle','#A0522D','c',1,'A wine jar stamped with the anchor of the harbour league. The wine is long gone; the smell is not.'],
    ['dt-scales','The Merchant’s Scales','gavel','#8E8E6A','c',1,'Brass scales from the wreck, still slightly crooked in the seller’s favour.'],
    ['dt-coin','The Tide Coin','coin','#C9A227','u',1,'Struck by the harbour league and spent from one end of {R} to the other, until the sea spent the harbour.'],
    ['dt-bell','The Harbour Bell','bell','#7A8B5A','u',2,'It rang the tides for two hundred years. Fishermen swear they still hear it on stormy nights.'],
    ['dt-ledger','The Waterlogged Ledger','book','#5C4A32','r',2,'The league’s last accounts, dried page by page. On the final page: “sea level rising, prices ditto”.'],
    ['dt-lamp','The Lighthouse Lens','lamp','#E9D27A','u',2,'A lens of ground glass from the league’s lighthouse, which guided ships in until it guided the sea in too.'],
    ['dt-charter','The League Charter','seal','#2A6F8F','r',3,'The charter of the twelve harbours of {R}, sealed in wax and wrapped in oilskin by someone who saw the flood coming.'],
    ['dt-figure','The Drowned Figurehead','statuette','#3E7F8C','l',3,'The figurehead of the league’s flagship: a woman holding a scroll aloft. The Great Statue’s sculptor came to sketch her.']]};
/* the eight later pasts: a name, a story, a theme the scholars know (land, sea or script), what it does for the nation,
   three sites (short, middle, long) and eight artefacts. Names and stories say “the Meridian Reach” and regText makes
   them the player's own region */
const DIG_META={
  'dg-fords':{n:'The Fords of the Meridian Reach',th:'land',fx:{culture:1,edu:1},d:'Long before any nation of the Meridian Reach had a flag, its first peoples farmed the river fords, buried their chiefs in mounds and met on a river island to agree its first law. Field digs bring their story back, piece by piece.'},
  'dg-tide':{n:'The Drowned Harbours of the Meridian Reach',th:'sea',fx:{tour:1,wealth:1},d:'Twelve harbour towns once ran the trade of the Meridian Reach as a league, with one coin, one charter and one lighthouse, until the sea rose and took them. Their wrecks and quaysides are waiting under the water.'}};
const DIG_POOL=[
  ['dg-copper','The Copper Kings of the Meridian Reach','land',{wealth:1,econ:1},'For three centuries the copper miners of the Meridian Reach were richer than its kings, and said so, loudly, on everything they owned.',
   [['slag','the Slag Hills','black heaps of smelter waste, where the copper miners threw away more than most nations ever owned',{food:15,timber:10}],
    ['adit','the Old Adit','a mine tunnel into the hillside, propped with timbers that creak politely',{food:20,timber:15,iron:10}],
    ['smelter','the Smelter Halls','the furnace halls of the copper guild, roofless and green with verdigris',{food:25,timber:15,oil:15,goods:15}]],
   [['dc-pick','The Miner’s Pick','spade','#8A6A3D','c',1,'Worn down to a stub by a miner who, the guild records say, “never once stopped talking about his knees”.'],
    ['dc-lamp','The Pit Lamp','lamp','#B8860B','c',1,'A copper lamp, still smelling faintly of tallow and the eleven hours before the end of a shift.'],
    ['dc-ingot','The Oxhide Ingot','ingot','#B87333','u',1,'Cast in the shape of a stretched hide, so traders in {R} could carry a fortune on one shoulder.'],
    ['dc-canary','The Canary Cage','case','#C9A227','u',2,'Small, brass and empty. The canary, the records say, retired with a pension.'],
    ['dc-tally','The Guild Tally Sticks','chain','#6E5A44','r',2,'Notched sticks counting every cartload from the mine. Three of them are notched suspiciously close together.'],
    ['dc-bellows','The Smelter’s Bellows','bundle','#7E5A3C','u',2,'Leather bellows that blew the furnaces of {R} for a hundred years and wheeze to this day.'],
    ['dc-seal','The Copper Guild Seal','seal','#3E8C6E','r',3,'The guild’s seal, gone green, which once outranked a royal signature in every tavern of the hills.'],
    ['dc-throne','The Copper Throne','chair','#B87333','l',3,'Beaten from a single sheet by the richest miner in {R}, who wanted a throne and could not see why only kings got one.']]],
  ['dg-abbey','The Silent Library of the Meridian Reach','script',{edu:1,culture:1},'An order of monks in the Meridian Reach took a vow of silence and wrote down everything instead: recipes, rumours, and the weather, every day, for four hundred years.',
   [['abbey','the Abbey Ruins','the broken walls of a hilltop abbey, where the herb garden has gone wild and very fragrant',{food:15,timber:10}],
    ['scriptorium','the Scriptorium','the long writing room, its floor still speckled with four centuries of spilled ink',{food:20,timber:15,goods:10}],
    ['crypt','the Bell Tower Crypt','a sealed vault below the bell tower, where the monks kept the books they would not show the bishop',{food:25,timber:10,oil:15,goods:15}]],
   [['da-inkpot','The Abbot’s Inkpot','jar','#2E3A5C','c',1,'Horn and lead. Its lid is carved with a finger held to the lips.'],
    ['da-candle','The Vigil Candle','candle','#E9D8A6','c',1,'Burned down to a stub during a winter in which, the chronicle notes, “nothing happened, and we wrote it down”.'],
    ['da-quill','The Copyist’s Quill','quill','#9C8C6A','u',1,'A goose quill sharpened so often there is hardly any goose left.'],
    ['da-herbal','The Abbey Herbal','book','#5C7A4A','u',2,'A book of every plant in {R} and what it cures. Under nettles: “nearly everything, if you are brave”.'],
    ['da-weather','The Four-Hundred-Year Weather Diary','scroll','#6A8CA8','r',2,'Every day’s weather in {R} for four centuries. Meteorologists weep with joy; the entries mostly say “drizzle”.'],
    ['da-bell','The Muffled Bell','bell','#7A8B5A','u',2,'Wrapped in wool by monks who wanted to ring for prayers without breaking their vow.'],
    ['da-map','The Map of Unwritten Places','map','#A8743C','r',3,'A map of {R} with blank spaces labelled, in tiny letters, “not telling”.'],
    ['da-gospel','The Golden Gospel','book','#C9A227','l',3,'Four hundred pages of gold leaf, and in the margins four hundred years of monks’ doodles of cats.']]],
  ['dg-village','The Abandoned Village of the Meridian Reach','land',{health:1,happy:1},'A whole village of the Meridian Reach was left empty overnight during the Great Fever. Its tables are still laid, its washing still on the line, its secrets still under the floorboards.',
   [['green','the Village Green','the overgrown green, where the maypole still stands and the stocks still wait',{food:15,timber:10}],
    ['barn','the Tithe Barn','the great barn where a tenth of every harvest went, and a tenth of every tenth went missing',{food:20,timber:15,goods:10}],
    ['pesthouse','the Pest House','the fever hospital outside the walls, where the village doctor kept notes that were years ahead of their time',{food:25,iron:10,oil:15,goods:15}]],
   [['dv-spoon','The Wooden Spoon','spoon','#A8743C','c',1,'Carved with the initials of a whole family, who apparently shared one spoon.'],
    ['dv-doll','The Rag Doll','statuette','#C27A7A','c',1,'Patched and patched again. A child of {R} loved her very much.'],
    ['dv-horseshoe','The Lucky Horseshoe','ring','#6E5A44','u',1,'Nailed above the inn door the wrong way up, which may explain a great deal.'],
    ['dv-tithe','The Tithe Ledger','book','#5C4A32','u',2,'Every sack of grain the village owed. A second ledger, hidden in the wall, lists every sack it actually paid.'],
    ['dv-mask','The Plague Doctor’s Mask','mask','#3E3A36','r',2,'The beak was stuffed with lavender and cloves. The doctor wrote that it did nothing, but smelled lovely.'],
    ['dv-maypole','The Maypole Crown','flower','#5C9A5C','u',2,'Ribbons faded to white, still knotted in the pattern of the last dance before the fever.'],
    ['dv-notes','The Fever Notes','scroll','#9C8C6A','r',3,'The village doctor’s notes: wash your hands, boil your water, keep away from the rats. {R} took two hundred years to listen.'],
    ['dv-bell','The Village Bell','bell','#C9A227','l',3,'Rung once to empty the village, and never again. The museum has agreed never to ring it.']]],
  ['dg-road','The King’s Road of the Meridian Reach','land',{econ:1,tour:1},'A king of the Meridian Reach built one road from one end of the land to the other, so his tax collectors could arrive everywhere on the same day. They did not.',
   [['milestones','the Milestones','a line of worn stones by the old road, each carved with how far it is to the capital, and each wrong',{food:15,timber:10}],
    ['tollhouse','the Toll House','the octagonal toll house, with a window on every side so the keeper missed no one',{food:20,timber:10,goods:10}],
    ['waystation','the Royal Waystation','the king’s own coaching inn, where he stopped, by the records, two hundred and twelve times',{food:25,timber:15,iron:15,goods:15}]],
   [['dr-milestone','The Wrong Milestone','tablet','#8E8E6A','c',1,'It says nine miles to the capital. It is forty. The mason was paid by the mile.'],
    ['dr-wheel','The Cart Wheel','gear','#7E5A3C','c',1,'A wheel with a dent from the most famous pothole in {R}, which had its own song.'],
    ['dr-boot','The Courier’s Boot','boot','#5C4A32','u',1,'One boot, worn through. The other, legend says, is still walking.'],
    ['dr-toll','The Toll Board','sign','#A0522D','u',2,'Prices for every traveller: a cart two pennies, a pig one penny, a pig in a cart, by special arrangement.'],
    ['dr-horn','The Post Horn','bugle','#C9A227','r',2,'Blown to announce the royal mail. Innkeepers of {R} learned to hide the good wine at the first note.'],
    ['dr-ticket','The Coach Ticket','ticket','#B5523A','u',2,'A ticket for the capital coach, one way, outside seat, “passengers to push on hills”.'],
    ['dr-map','The Royal Road Map','map','#2A6F8F','r',3,'The king’s own map of the road, with every inn marked and rated in his handwriting. Most get “adequate”.'],
    ['dr-carriage','The Golden Carriage Crest','crown','#C9A227','l',3,'The crest from the royal carriage, found in a ditch where the carriage met the pothole.']]],
  ['dg-starfall','The Star-Fall Cult of the Meridian Reach','script',{culture:1,sci:1},'When a star fell on the Meridian Reach, a cult grew up around the crater, watching the sky for the next one. It never came, but they took excellent notes.',
   [['rim','the Crater Rim','the rim of a crater full of glassy stones and the odd lost sheep',{food:15,oil:10}],
    ['circle','the Stone Circle','a ring of standing stones lined up, the cult believed, with where the next star would fall',{food:20,timber:15,goods:10}],
    ['skytemple','the Sky Temple','the cult’s temple at the crater’s heart, its roof open to the sky so nothing could be missed',{food:25,iron:15,oil:15,goods:15}]],
   [['ds-glass','The Star Glass','crystal','#3E7F8C','c',1,'Green glass made when the star hit. It glows, slightly, in a way the museum’s insurers do not like.'],
    ['ds-bead','The Meteor Bead','orb','#5C5C6E','c',1,'Iron from the sky, polished into a bead and worn by a cultist who considered it lucky.'],
    ['ds-rock','The Fallen Fragment','rock','#4A4A4A','u',1,'A lump of the star itself, heavier than it looks and colder than it should be.'],
    ['ds-chart','The Sky Chart','map','#2E3A5C','u',2,'Every star over {R}, plotted on deerskin, with a large arrow and the words “next one here”.'],
    ['ds-dial','The Cultist’s Sundial','clock','#9C8C6A','r',2,'It tells the time, the season, and how long until the end of the world. That part is fast.'],
    ['ds-robe','The Watcher’s Robe','glove','#4A3A6E','u',2,'Embroidered with stars on the outside and pockets for snacks on the inside: watching was long work.'],
    ['ds-orrery','The Bronze Orrery','orrery','#B87333','r',3,'A model of the heavens with one extra planet, labelled “ours, soon”.'],
    ['ds-crown','The Star Crown','tiara','#E9D27A','l',3,'Set with a shard of the star itself, worn by the high watcher of {R} on clear nights only.']]],
  ['dg-fort','The Frontier Fort of the Meridian Reach','land',{mil:1,safety:1},'At the edge of the old Meridian Reach a garrison held a fort for sixty years against an enemy that never came. They were very well prepared, and very bored.',
   [['ditch','the Outer Ditch','the defensive ditch, where the garrison threw everything they no longer wanted',{food:15,timber:10}],
    ['barracks','the Barracks','long rows of bunks, carved all over with sixty years of names, dates and complaints',{food:20,iron:10,goods:10}],
    ['commander','the Commander’s House','the commander’s quarters, with the only glass windows and the only good chair',{food:25,timber:15,iron:15,goods:15}]],
   [['dfo-button','The Uniform Button','medal','#B8860B','c',1,'Brass, stamped with the fort’s motto: “Ready” (and underneath, scratched: “for what”).'],
    ['dfo-dice','The Guardroom Dice','rook','#E9D8A6','c',1,'Bone dice, slightly loaded. Sixty years of boredom were spent with them.'],
    ['dfo-spear','The Sentry’s Spear','sceptre','#6E5A44','u',1,'Its point is sharp, its shaft worn smooth by a sentry who leaned on it for forty years.'],
    ['dfo-letter','The Letter Home','letter','#E9D8A6','u',2,'“Dear mother, nothing has happened again. The food is bad. Please send socks.”'],
    ['dfo-drum','The Garrison Drum','music','#A0522D','r',2,'It beat the alarm only once, for a goat. The goat was repelled.'],
    ['dfo-helmet','The Crested Helmet','hat','#7E8C8F','u',2,'Worn on parade, which at this fort was every day, there being nothing else to do.'],
    ['dfo-orders','The Standing Orders','scroll','#9C8C6A','r',3,'Sixty years of orders from the capital of {R}. The last one says: “Hold the fort.” Nobody ever sent another.'],
    ['dfo-banner','The Fort Banner','flag','#B5523A','l',3,'Never lowered, never captured, and so never washed, which conservators confirm.']]],
  ['dg-pearl','The Pearl Divers of the Meridian Reach','sea',{tour:1,wealth:1},'Along the warm shallows of the Meridian Reach, generations of divers held their breath for pearls, and built a whole town on what they brought up.',
   [['midden','the Shell Middens','great banks of opened oyster shells, piled up over a thousand years of lunches',{food:15,oil:10}],
    ['beds','the Pearl Beds','the old oyster beds, where divers went down on a single breath and a rope',{food:20,oil:15,goods:10}],
    ['divertemple','the Diver’s Temple','a temple on a sunken reef, built to thank the sea for every diver it gave back',{food:25,iron:15,oil:20,goods:15}]],
   [['dp-knife','The Shucking Knife','key','#7E8C8F','c',1,'Short, strong and notched with every pearl its owner ever found. There are three notches.'],
    ['dp-basket','The Diver’s Basket','case','#A8743C','c',1,'Woven to sink fast and come up full. It mostly came up with lunch.'],
    ['dp-weight','The Stone Weight','rock','#5C5C6E','u',1,'Carried down to sink quickly, dropped on the way up. Thousands lie on the beds of {R}.'],
    ['dp-shell','The Mother-of-Pearl Comb','shell','#E9D8E8','u',2,'Cut from an oyster shell and polished until it shines like the inside of a wave.'],
    ['dp-scale','The Pearl Trader’s Scale','gavel','#B8860B','r',2,'Weighed pearls by the grain. The divers swore it was fair; the traders swore it was very fair.'],
    ['dp-goggles','The Tortoiseshell Goggles','periscope','#8A6A3D','u',2,'The first diving goggles in {R}, which let divers see what they had been grabbing for centuries.'],
    ['dp-necklace','The Divers’ Necklace','chain','#E9E4DA','r',3,'One pearl from every diving family of the town, strung together for a wedding nobody forgot.'],
    ['dp-pearl','The Moon Pearl','orb','#F2EEE6','l',3,'The size of a pigeon’s egg. The diver who found it gave it to the temple and lived on the story for fifty years.']]],
  ['dg-theatre','The Buried Theatre of the Meridian Reach','script',{culture:1,happy:1},'A landslide buried the grand theatre of the Meridian Reach in the middle of an opening night. The audience escaped. The scenery, costumes and the critic’s notes did not.',
   [['pit','the Orchestra Pit','the sunken pit where the band played on as the hill came down, and where their music stands still stand',{food:15,timber:10}],
    ['dressing','the Dressing Rooms','a warren of little rooms behind the stage, full of wigs, mirrors and dramatic notes to the director',{food:20,timber:15,goods:10}],
    ['royalbox','the Royal Box','the gilded box above the stage, which the ruler of the day booked and never once turned up to',{food:25,timber:15,oil:15,goods:15}]],
   [['dth-ticket','The Opening Night Ticket','ticket','#B5523A','c',1,'Stalls, row C. The show did not finish, and {R} has argued for two centuries about a refund.'],
    ['dth-fan','The Painted Fan','feather','#C27A7A','c',1,'Painted with the theatre’s own front. Fanning with it during the first act was considered rude.'],
    ['dth-mask','The Comedy Mask','mask','#E9D27A','u',1,'Its tragic twin has never been found. The comedy mask is, staff report, slightly smug about it.'],
    ['dth-wig','The Leading Lady’s Wig','hat','#8A6A3D','u',2,'Two feet tall and built on a wire frame. A small bird’s nest was found inside, empty.'],
    ['dth-score','The Unfinished Score','music','#2E3A5C','r',2,'The composer’s manuscript of the opera, stopping mid-bar, where the hill came in.'],
    ['dth-review','The Critic’s Notebook','book','#5C4A32','u',2,'“First act promising. The set is very convincing: one almost believes the hill is moving.”'],
    ['dth-chandelier','The Crystal Chandelier','candle','#E9D8A6','r',3,'Six hundred crystals, every one intact. It came down with the hill and simply kept shining.'],
    ['dth-crown','The Stage Crown','crown','#C9A227','l',3,'Tin, glass and gold paint, worn by the actor playing the king of {R}, who was holding it when they dug him out, still in character.']]]];
for(const [sid,n,th,fx,d,sites,items] of DIG_POOL){
  DIG_SETS.push(sid);DIG_META[sid]={n,th,fx,d};DIG_ITEMS[sid]=items;
  sites.forEach(([k,sn,sd,cost],i)=>DIG_SITES.push({k,set:sid,n:sn,d:sd,h:[8,14,24][i],tier:i+1,cost}));
}
const DIG_FOUND=id=>colF(n=>Array.isArray(n.digF)&&n.digF.includes(id));
for(const sid of DIG_SETS){
  const M=DIG_META[sid];
  const s={id:sid,u:[],fx:M.fx,dig:1,th:M.th,items:DIG_ITEMS[sid].map(([id,n,g,c,r,tier,l])=>({id,n,g,c,r,tier,l,h:'Found on a field dig: '+list(DIG_SITES.filter(x=>x.set===sid&&x.tier>=tier).map(x=>x.n))+'.',q:DIG_FOUND(id),set:sid}))};
  Object.defineProperty(s,'n',{get:()=>regText(M.n),enumerable:true});
  Object.defineProperty(s,'d',{get:()=>regText(M.d),enumerable:true});
  COL_SETS.push(s);COL_SET_BY_ID[sid]=s;for(const a of s.items){COL_ITEMS.push(a);COL_BY_ID[a.id]=a;}
}
/* the region's name in an artefact's label */
colFill=(f=>function(t,n){return f(String(t).replace(/\{R\}/g,()=>REG.the),n);})(colFill);
const digSet=id=>COL_SET_BY_ID[id];
function digHeld(n,sid){const own=colOwned(n);return digSet(sid).items.filter(a=>own[a.id]).length;}
const digDone=(n,sid)=>digHeld(n,sid)>=digSet(sid).items.length;
/* the reward of a collection: the first two bring 2 land credits at half way and 7 more when complete, the later ones 1 and 4 */
const digRew=sid=>DIG_FIRST.includes(sid)?[2,7]:[1,4];
function digCredits(n){if(!n||n.npc)return 0;let k=0;for(const sid of DIG_SETS){const h=digHeld(n,sid),L=digSet(sid).items.length,[a,b]=digRew(sid);if(h*2>=L)k+=a;if(h>=L)k+=b;}return k;}
landEarned=(f=>function(n){return f.apply(this,arguments)+digCredits(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+digCredits(n);})(earnedAt);
colRewardWords=(f=>function(s){if(!s||!s.dig)return f(s);const [a,b]=digRew(s.id);return `${a} land credit${a===1?'':'s'} at half way and ${b} more when complete, and `+f(s);})(colRewardWords);

/* ── which pasts are being dug: the first two, then the later ones in an order of the nation's own (from its id), two at a
   time. A complete collection leaves the digs office for the Finished excavations shelf and the next one takes its place. */
const DIG_OPEN=2;
function digSeed(n){return n&&S.nation&&(n===S.nation||!n.npc&&n.name===S.nation.name)?myId():String((n&&(n.uid||n.id||n.name))||'me');}
function digOrder(n){const seed=digSeed(n);return DIG_FIRST.concat(DIG_POOL.map(p=>p[0]).sort((a,b)=>hash(seed+':'+a)-hash(seed+':'+b)||(a<b?-1:1)));}
function digActive(n){return digOrder(n).filter(sid=>!digDone(n,sid)).slice(0,DIG_OPEN);}
const digRetired=n=>digOrder(n).filter(sid=>digDone(n,sid));
/* when a collection was found complete (its last find), from the find times (n.dgT); 0 when not known */
function digDoneAt(n,sid){const T=(n&&n.dgT)||{};let t=0;for(const a of digSet(sid).items){if(!T[a.id])return 0;t=Math.max(t,T[a.id]);}return t;}
/* when a later collection opened: when the collection whose place it took was completed */
function digOpenedAt(n,sid){if(DIG_FIRST.includes(sid))return 0;const ord=digOrder(n),ret=ord.filter(x=>digDone(n,x)).map(x=>digDoneAt(n,x)).filter(Boolean).sort((a,b)=>a-b);const i=ord.indexOf(sid)-DIG_OPEN;return i>=0&&i<ret.length?ret[i]:0;}
COMMIT_HOOKS.push((n,old)=>{
  if(!n||n.npc||!old)return [];const out=[];
  for(const sid of DIG_SETS){const L=digSet(sid).items.length,a=digHeld(old,sid),b=digHeld(n,sid),[r1,r2]=digRew(sid);
    if(a*2<L&&b*2>=L&&b<L)out.push(`Half of ${colSetThe(digSet(sid))} collection is on display: ${r1} land credit${r1===1?'':'s'} for the map.`);
    if(a<L&&b>=L)out.push(`${cap1(colSetThe(digSet(sid)))} collection is complete: ${r2} land credits for the map. It moves to the Finished excavations shelf.`);}
  const was=new Set(digActive(old));for(const sid of digActive(n))if(!was.has(sid))out.push(`A new trail: your diggers have found the way to ${colSetThe(digSet(sid))}. Three new sites wait in the Field digs office.`);
  return out;
});

/* ── the Institute of Field Archaeology: one per nation, and a second dig at a time ── */
Object.assign(BUILDINGS,{digs:{n:'Institute of Field Archaeology',c:'soc',one:1,d:'Lets the Museum run two field digs at the same time instead of one, and every dig rolls 2 higher. One per nation.',
  q:'Trains diggers, labels finds and keeps a very large collection of small brushes.',cost:{timber:30,iron:10,goods:30},h:8,icon:'column'}});
function digInst(n){if(!n||n.npc)return false;const now=Date.now();try{return cityList(n).some(c=>(c.b||[]).some(b=>b&&b.k==='digs'&&b.d<=now));}catch(e){return false;}}
const digSlots=n=>digInst(n)?2:1;

/* ── the ground of the region: what the diggers dig through, from the region's own geography ── */
function digGround(R){const g=(R||REG||{}).geo||{},L=(g.lat||[40,40]).map(Math.abs),lat=(L[0]+L[L.length-1])/2;
  if(lat>=58)return ['frozen ground','the diggers thaw each trench with braziers before the first spadeful'];
  if((g.wet||0)<=-0.5)return ['sand and dust','the diggers sieve the sand by hand and drink their tea gritty'];
  if((g.isles||0)>=0.85)return ['reef and shallows','half the diggers are divers, and the finds come up in buckets'];
  if((g.wet||0)>=0.7)return ['peat and bog','the bog keeps everything, and the diggers work on planks'];
  if((g.relief||0)>=0.85)return ['scree and rock','the diggers rope up for the steeper trenches'];
  if((g.forest||0)>=0.85)return ['roots and leaf mould','the diggers saw through roots older than the nations'];
  return ['meadow soil','the diggers work in neat squares of turf and string'];}

/* ── a dig's length: quick, standard or long ── */
const DIG_LEN=[{k:'quick',n:'Quick look',h:0.5,c:0.6,m:-3},{k:'std',n:'Standard dig',h:1,c:1,m:0},{k:'long',n:'Long expedition',h:1.75,c:1.5,m:3}];
const digLen=d=>DIG_LEN[d&&Number.isInteger(d.L)?d.L:1]||DIG_LEN[1];
const digCost=(site,L,half)=>{const o={};for(const r of Object.keys(site.cost))o[r]=Math.ceil(site.cost[r]*DIG_LEN[L].c*(half?0.5:1));return o;};

/* ── what happens on the way: one dig in three meets something, decided from when it set out, seen from half way ── */
const DIG_EVENTS=[
  {k:'storm',t:'A storm flooded the trench for two days.',m:-2},
  {k:'farmer',t:'A farmer brought in something his plough turned up last spring.',m:3},
  {k:'rival',t:'A rival museum’s team turned up at the same site, and the two crews argued over every square metre.',m:-1,goods:10},
  {k:'volunteers',t:'Schoolchildren from the nearest town came to help, and found a trench nobody had thought of.',m:2},
  {k:'map',t:'An old map in a junk shop showed where the last diggers gave up, a metre short.',m:4},
  {k:'collapse',t:'A trench wall collapsed overnight. Nobody was hurt, but a week went into shoring it up.',m:-3},
  {k:'cook',t:'The camp cook turned out to be a retired archaeologist, and very opinionated.',m:2}];
function digEvent(d){if(!d)return null;const h=hash('dge:'+d.s+':'+d.t0);return h%3===0?DIG_EVENTS[(h>>>4)%DIG_EVENTS.length]:null;}
const digHalf=(d,now)=>now>=d.t0+(d.t1-d.t0)/2;

/* ── the scholar: one specialist at a time, for a week, who knows the land, the sea or old writing ── */
const DIG_SCH={land:{n:'a field surveyor',d:'reads the land: barrows, roads, mines and forts'},sea:{n:'a marine archaeologist',d:'knows wrecks, harbours and reefs'},script:{n:'a palaeographer',d:'reads old writing: libraries, temples and theatres'}};
const DIG_SCH_COST={goods:40,food:20},DIG_SCH_MS=7*DAY,DIG_SCH_MOD=3;
function digSch(n,now){const s=n&&n.dgs;return s&&DIG_SCH[s.k]&&s.t>(now||Date.now())?s:null;}

/* ── pity: every dig that comes back empty-handed from a collection adds 2 to the next roll there, up to +10 ── */
const digPity=(n,sid)=>Math.min(10,2*Math.floor(num0(((n&&n.dgp)||{})[sid])));

/* ── sending a dig, and opening its crates ── */
function digMod(n,site,d,now){
  const s=n.s||{};let m=Math.floor((s.sci||0)/25)+Math.floor((s.culture||0)/25)+(digInst(n)?2:0);
  if(site){m+=digPity(n,site.set);const sc=digSch(n,now);if(sc&&digSet(site.set).th===sc.k)m+=DIG_SCH_MOD;}
  if(d){m+=digLen(d).m;if(d.c===1)m+=3;if(d.c===2)m-=2;const ev=digEvent(d);if(ev)m+=ev.m;if(d.j&&digJointOn(n,d))m+=3;}
  return m;
}
function digPlan(n,k,L,joint){
  const site=DIG_SITES[k];if(!site)return {why:'No such site.'};L=Number.isInteger(L)&&DIG_LEN[L]?L:1;
  const cost=digCost(site,L,!!joint);
  const busy=(n.dig||[]).length,st=stockNow(n),lack=lacking(cost,st),missing=digSet(site.set).items.filter(a=>a.tier<=site.tier&&!colOwned(n)[a.id]).length;
  let why='';if(busy>=digSlots(n))why=digSlots(n)>1?'Both of your digs are out.':'Your dig is still out. An Institute of Field Archaeology lets you run two.';
  else if((n.dig||[]).some(d=>d.s===k))why='A dig is already working here.';
  else if(!joint&&!digActive(n).includes(site.set))why='Your diggers have not found the trail to this site yet.';
  else if(lack.length)why=`You need ${list(lack)} more.`;
  return {site,why,missing,cost,L,mod:digMod(n,site,{L,t0:-1,s:-1})};
}
function digSend(k,L,inv){
  const n0=S.nation;if(!n0||n0.npc)return;const P=digPlan(n0,k,L);if(P.why){toast(P.why);return;}
  const now=Date.now(),n=clone(n0),st=stockNow(n0,now);for(const r of RES)st[r]-=P.cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const d={s:k,t0:now,t1:now+Math.round(P.site.h*DIG_LEN[P.L].h*3600e3),r:1+Math.floor(Math.random()*20),L:P.L};
  const x=inv&&findNation(inv);if(x&&!x.me&&!x.npc)d.j={to:x.id};
  n.dig=(n.dig||[]).concat(d);commit(n);render();
  const g=digGround();
  toast(`The diggers have set out for ${P.site.n}, through ${g[0]}. They report back in ${fmtDur(d.t1-now)}.${d.j?` ${x.n.name} can join the dig for half the cost.`:''}`);
}
/* a joint dig: the inviter's dig names the partner (j.to); the partner joins with a dig of its own at the same site for half
   the cost (j.of, j.t: the inviter's start) and notes it in n.dgJ. Both roll 3 higher while the other is digging too. */
function digJointOn(n,d){
  if(!d||!d.j)return false;
  if(d.j.of)return true;
  const x=findNation(d.j.to);if(!x||x.me)return false;
  return (Array.isArray(x.n.dgJ)?x.n.dgJ:[]).includes(myId()+':'+d.t0);
}
function digInvites(now){
  const me=myId(),mine=new Set(Array.isArray(S.nation&&S.nation.dgJ)?S.nation.dgJ:[]),out=[];
  for(const x of allNations())if(!x.me&&!x.npc)for(const d of (x.n.dig||[]))if(d&&d.j&&d.j.to===me&&d.t1>now&&!mine.has(x.id+':'+d.t0)&&DIG_SITES[d.s])out.push({x,d});
  return out;
}
function digJoin(from,t0){
  const n0=S.nation,now=Date.now(),inv=digInvites(now).find(v=>v.x.id===from&&v.d.t0===t0);if(!n0||!inv){toast('That dig has moved on.');return;}
  const P=digPlan(n0,inv.d.s,1,true);if(P.why){toast(P.why);return;}
  const n=clone(n0),st=stockNow(n0,now);for(const r of RES)st[r]-=P.cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.dig=(n.dig||[]).concat({s:inv.d.s,t0:now,t1:Math.max(now+3600e3,inv.d.t1),r:1+Math.floor(Math.random()*20),L:1,j:{of:from,t:t0}});
  n.dgJ=(Array.isArray(n0.dgJ)?n0.dgJ:[]).concat(from+':'+t0).slice(-20);digCount(n,'j');
  commit(n);render();toast(`Your diggers have joined ${inv.x.n.name}’s team at ${P.site.n}. Both crews roll 3 higher.`);
}
function digCount(n,k){n.dgc={...(n.dgc||{})};n.dgc[k]=num0(n.dgc[k])+1;}
/* half way through, a choice: dig deeper (half as long again, +3) or come home now (−2) */
function digChoose(i,c){
  const n0=S.nation,now=Date.now(),d=n0&&(n0.dig||[])[i];if(!d||d.c||d.t1<=now||!digHalf(d,now)||(c!==1&&c!==2))return;
  const n=clone(n0),e={...d,c};if(c===1){e.t1=d.t1+Math.round((d.t1-d.t0)*0.5);digCount(n,'d');}else e.t1=now;
  n.dig=n0.dig.map((x,j)=>j===i?e:x);commit(n);render();
  toast(c===1?`The diggers go deeper at ${DIG_SITES[d.s].n}: back in ${fmtDur(e.t1-now)}, rolling 3 higher.`:`The diggers pack up at ${DIG_SITES[d.s].n} and come home now, with what they have.`);
}
/* 5 or less finds nothing (a 1 always does), more finds a missing artefact of the site's tier or below, and a roll of
   20 (or 24 with help) finds two. A find the museum already has comes back as a spare, to give away, lend or sell. */
const DIG_SPARE_MAX=12,DIG_SPARE_GOODS=15;
function digOpen(i){
  const n0=S.nation,now=Date.now(),d=n0&&(n0.dig||[])[i];if(!d||d.t1>now)return;
  const n=clone(n0),site=DIG_SITES[d.s],eff=d.r+digMod(n0,site,d,now),own=colOwned(n0),ev=digEvent(d);
  const pool=digSet(site.set).items.filter(a=>a.tier<=site.tier&&!own[a.id]&&!(n0.digF||[]).includes(a.id));
  const have=digSet(site.set).items.filter(a=>a.tier<=site.tier&&(own[a.id]||(n0.digF||[]).includes(a.id)));
  const rnd=rng(hash(myId()+':'+d.t0)),take=d.r===1||eff<=5?0:(d.r===20||eff>=24)?2:1,got=[],spare=[];
  const pick=list=>{const w=list.map(a=>({c:6,u:4,r:2,l:1}[a.r]||3)),T=w.reduce((x,y)=>x+y,0);let p=rnd()*T,q=0;while(p>w[q]&&q<w.length-1){p-=w[q];q++;}return list.splice(q,1)[0];};
  for(let j=0;j<take;j++){if(pool.length)got.push(pick(pool));else if(have.length)spare.push(have[Math.floor(rnd()*have.length)]);}
  n.dig=(n0.dig||[]).filter((_,j)=>j!==i);
  if(ev){digCount(n,'e');if(ev.goods){const st=stockNow(n,now);st.goods=stockLimit(n,'goods',st.goods+ev.goods,st.goods);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;}}
  if(d.j&&digJointOn(n0,d)&&d.j.to)digCount(n,'j');
  n.dgp={...(n0.dgp||{})};
  let msg;
  if(got.length){n.digF=[...new Set((n0.digF||[]).concat(got.map(a=>a.id)))];n.dgT={...(n0.dgT||{})};for(const a of got)n.dgT[a.id]=now;delete n.dgp[site.set];
    msg=`From ${site.n}: ${list(got.map(a=>colIn(a,n0)))}, now on display in the Museum.`;}
  if(spare.length){n.dgx=(Array.isArray(n0.dgx)?n0.dgx:[]).concat(spare.map(a=>a.id)).slice(-DIG_SPARE_MAX);
    msg=(msg?msg+' ':`From ${site.n}: `)+`${got.length?'And a':'A'} spare ${spare.length>1?'pair':'one'}: ${list(spare.map(a=>colIn(a,n0)))}, which your museum already has. Give it away or sell it from the Field digs office.`;}
  if(!got.length&&!spare.length){
    if(take&&!pool.length){const st=stockNow(n,now);st.goods=stockLimit(n,'goods',st.goods+20,st.goods);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;msg=`Your museum already has everything ${site.n} can give, so the finds were sold to other museums: 20 goods.`;}
    else{n.dgp[site.set]=Math.min(5,num0(n.dgp[site.set])+1);applyEffects(n,{culture:0.5});msg=`The diggers came back from ${site.n} with pottery, a great deal of mud and a lot of opinions. Nothing for the museum this time; culture rose a little, and the next dig there rolls ${digPity(n,site.set)} higher.`;}}
  if(!Object.keys(n.dgp).length)delete n.dgp;
  commit(n);
  S.digReveal={site:d.s,got:got.map(a=>a.id),spare:spare.map(a=>a.id),ev:ev?ev.k:'',msg,t:now};
  render();toast(msg);
  try{sfx(got.length||spare.length?'win':'lose',200);}catch(e){}
}
function digHire(k){
  const n0=S.nation,now=Date.now();if(!n0||!DIG_SCH[k])return;if(digSch(n0,now)){toast('Your scholar is still with the diggers.');return;}
  const st=stockNow(n0,now),lack=lacking(DIG_SCH_COST,st);if(lack.length){toast(`You need ${list(lack)} more.`);return;}
  const n=clone(n0);for(const r of RES)st[r]-=DIG_SCH_COST[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;n.dgs={k,t:now+DIG_SCH_MS};
  commit(n);render();toast(`You have hired ${DIG_SCH[k].n} for a week: every dig at a ${k==='script'?'site of old writing':k==='sea'?'site under the sea':'site on land'} rolls ${DIG_SCH_MOD} higher.`);
}

/* ── spares: give one to another player (n.dgg), who takes it from your record (n.dgr), or sell it ── */
const DIG_KEEP=30*DAY;
const digList=(n,k)=>Array.isArray(n&&n[k])?n[k]:[];
function digGiveSpare(id,to){
  const n0=S.nation,now=Date.now(),x=findNation(to),i=digList(n0,'dgx').indexOf(id);if(i<0||!x||x.me||x.npc||!COL_BY_ID[id])return;
  const n=clone(n0);n.dgx=digList(n0,'dgx').filter((_,j)=>j!==i);n.dgg=digList(n0,'dgg').filter(g=>now-g.t<DIG_KEEP).concat({id,to,t:now}).slice(-20);digCount(n,'g');
  commit(n);S.digTo=null;render();toast(`${cap1(colIn(COL_BY_ID[id],n0))} is packed in straw and on its way to ${x.n.name}’s museum.`);
}
function digSellSpare(id){
  const n0=S.nation,now=Date.now(),i=digList(n0,'dgx').indexOf(id);if(i<0)return;
  const n=clone(n0);n.dgx=digList(n0,'dgx').filter((_,j)=>j!==i);const st=stockNow(n,now);st.goods=stockLimit(n,'goods',st.goods+DIG_SPARE_GOODS,st.goods);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  commit(n);render();toast(`A collector paid ${DIG_SPARE_GOODS} goods for the spare.`);
}
function digGiftsIn(now){
  const me=myId(),took=new Set(digList(S.nation,'dgr')),out=[];
  for(const x of allNations())if(!x.me&&!x.npc)for(const g of digList(x.n,'dgg'))if(g&&g.to===me&&now-g.t<DIG_KEEP&&COL_BY_ID[g.id]&&!took.has(x.id+':'+g.t))out.push({...g,x});
  return out;
}
function digTake(from,t){
  const n0=S.nation,now=Date.now(),g=digGiftsIn(now).find(v=>v.x.id===from&&v.t===t);if(!n0||!g)return;
  const n=clone(n0),a=COL_BY_ID[g.id],had=!!colOwned(n0)[g.id]||digList(n0,'digF').includes(g.id);
  n.dgr=digList(n0,'dgr').concat(from+':'+t).slice(-60);
  if(had)n.dgx=digList(n0,'dgx').concat(g.id).slice(-DIG_SPARE_MAX);else{n.digF=[...new Set(digList(n0,'digF').concat(g.id))];n.dgT={...(n0.dgT||{}),[g.id]:now};n.dgG=[...new Set(digList(n0,'dgG').concat(g.id))];}
  commit(n);render();toast(had?`${g.x.n.name} sent ${colIn(a,n0)}; your museum already has one, so it goes with your spares.`:`${cap1(colIn(a,n0))}, a gift from ${g.x.n.name}, is now on display in your Museum.`);
}
/* ── the region's finds: who found what lately, and who found each legendary piece first ── */
function digRegionFinds(mine){
  const out=[];
  for(const row of allNations()){if(row.npc)continue;const x=row.me&&mine?{...row,n:mine}:row,T=(x.n&&x.n.dgT)||{},gifts=new Set(digList(x.n,'dgG'));for(const id of Object.keys(T))if(COL_BY_ID[id]&&!gifts.has(id)&&isFinite(T[id])&&T[id]>0)out.push({id,t:T[id],x});}
  /* Equal times resolve by nation id, the same way for every viewer. */
  return out.sort((a,b)=>b.t-a.t||(a.x.id<b.x.id?1:a.x.id>b.x.id?-1:0));
}
function digFirsts(all){const f={};for(const v of (all||digRegionFinds()).slice().reverse())if(COL_BY_ID[v.id].r==='l'&&!f[v.id])f[v.id]=v;return f;}

NORM_HOOKS.push((n,d)=>{
  const id=v=>typeof v==='string'&&v.length>0&&v.length<=200,tm=v=>typeof v==='number'&&isFinite(v)&&v>0,art=v=>typeof v==='string'&&COL_BY_ID[v]&&DIG_SETS.includes(COL_BY_ID[v].set);
  if(Array.isArray(d.dig))n.dig=d.dig.filter(x=>x&&Number.isInteger(x.s)&&DIG_SITES[x.s]&&typeof x.t0==='number'&&typeof x.t1==='number'&&isFinite(x.t1)).slice(0,2).map(x=>{
    const o={s:x.s,t0:x.t0,t1:x.t1,r:clamp(Math.round(num0(x.r)),1,20)};if(Number.isInteger(x.L)&&DIG_LEN[x.L])o.L=x.L;if(x.c===1||x.c===2)o.c=x.c;
    if(x.j&&typeof x.j==='object'){if(id(x.j.to))o.j={to:x.j.to};else if(id(x.j.of)&&tm(x.j.t))o.j={of:x.j.of,t:x.j.t};}return o;});
  if(Array.isArray(d.digF)){const a=[...new Set(d.digF.filter(art))];if(a.length)n.digF=a;}
  if(Array.isArray(d.dgG)){const a=[...new Set(d.dgG.filter(art))];if(a.length)n.dgG=a;}
  if(d.dgT&&typeof d.dgT==='object'){const o={};for(const k of Object.keys(d.dgT))if(art(k)&&tm(d.dgT[k]))o[k]=d.dgT[k];if(Object.keys(o).length)n.dgT=o;}
  if(d.dgp&&typeof d.dgp==='object'){const o={};for(const k of Object.keys(d.dgp))if(DIG_SETS.includes(k)&&num0(d.dgp[k])>0)o[k]=clamp(Math.floor(num0(d.dgp[k])),1,5);if(Object.keys(o).length)n.dgp=o;}
  if(d.dgs&&DIG_SCH[d.dgs.k]&&tm(d.dgs.t))n.dgs={k:d.dgs.k,t:d.dgs.t};
  if(d.dgc&&typeof d.dgc==='object'){const o={};for(const k of ['j','g','d','e'])if(num0(d.dgc[k])>0)o[k]=Math.floor(num0(d.dgc[k]));if(Object.keys(o).length)n.dgc=o;}
  if(Array.isArray(d.dgx)){const a=d.dgx.filter(art).slice(-DIG_SPARE_MAX);if(a.length)n.dgx=a;}
  if(Array.isArray(d.dgg)){const a=d.dgg.filter(g=>g&&art(g.id)&&id(g.to)&&tm(g.t)).slice(-20).map(g=>({id:g.id,to:g.to,t:g.t}));if(a.length)n.dgg=a;}
  for(const k of ['dgJ','dgr'])if(Array.isArray(d[k])){const a=d[k].filter(id).slice(k==='dgr'?-60:-20);if(a.length)n[k]=a;}
});
NOTIF_SOURCES.push((n,now)=>{
  const out=(n.dig||[]).filter(d=>d.t1<=now).map(d=>({t:d.t1,k:'dig',kl:'Museum',txt:`Your diggers are back from ${DIG_SITES[d.s].n}. Open the crates in the Museum.`,go:'museum'}));
  if(n===S.nation&&!n.npc){
    for(const sid of digActive(n)){const t=digOpenedAt(n,sid);if(t&&now-t<7*DAY)out.push({t,k:'dig',kl:'Museum',txt:`A new trail: your diggers have found the way to ${colSetThe(digSet(sid))}.`,go:'museum'});}
    try{for(const v of digInvites(now))out.push({t:v.d.t0,k:'dig',kl:'Museum',txt:`${v.x.n.name} invites your diggers to a joint dig at ${DIG_SITES[v.d.s].n}.`,go:'museum'});
      for(const g of digGiftsIn(now))out.push({t:g.t,k:'dig',kl:'Museum',txt:`${g.x.n.name} sent your museum ${colIn(COL_BY_ID[g.id],n)}.`,go:'museum'});}catch(e){}
  }
  return out;
});

/* ── the hall ── */
MU_HALLS.splice(MU_HALLS.length-1,0,['digs','Field digs']);MU_HALL_NM.digs='The Field Digs Office';
MU_WALL.digs='Diggers, crates and the past of the region, a spadeful at a time.';
function digReveal(){
  const R=S.digReveal;if(!R||Date.now()-R.t>10*60e3)return '';const site=DIG_SITES[R.site],items=R.got.map(id=>[id,0]).concat(R.spare.map(id=>[id,1]));
  const ev=R.ev&&DIG_EVENTS.find(e=>e.k===R.ev);
  return `<div class="dig-rv" role="dialog" aria-modal="false" aria-labelledby="dig-rv-h"><h3 class="sub-h" id="dig-rv-h">The crates from ${esc(site.n)}</h3>
    ${ev?`<p class="hint">${esc(ev.t)}</p>`:''}
    <div class="dig-crates">${items.length?items.map(([id,sp],i)=>{const a=COL_BY_ID[id];return `<div class="dig-crate r-${a.r}" style="--d:${i*0.35}s"><span class="dig-lid" aria-hidden="true"></span><span class="dig-in">${colGlyph(a,false,54)}<b>${esc(colName(a,S.nation))}</b><span class="hint">${esc(COL_RAR[a.r][0])}${sp?' · spare':''}</span></span></div>`;}).join('')
      :`<div class="dig-crate r-none"><span class="dig-lid" aria-hidden="true"></span><span class="dig-in"><b>Mud</b><span class="hint">and opinions</span></span></div>`}</div>
    <p>${esc(R.msg||'')}</p><button type="button" class="btn ghost" data-act="dig-rv-x">Close the crates</button></div>`;
}
function muDigs(x,now,vis){
  const n=x.n;if(vis)return `<p class="hint">${esc(n.name)} keeps its digging plans to itself.</p>`;
  const own=colOwned(n),slots=digSlots(n),out=(n.dig||[]),act=digActive(n),ret=digRetired(n),L=Number.isInteger(S.digLen)?S.digLen:1,sc=digSch(n,now),g=digGround();
  const others=allNations().filter(y=>!y.me&&!y.npc&&y.n&&y.n.name);
  const running=out.map((d,i)=>{const s=DIG_SITES[d.s],back=d.t1<=now,half=digHalf(d,now),ev=half?digEvent(d):null,jo=d.j?digJointOn(n,d):false,jx=d.j&&findNation(d.j.to||d.j.of);
    const tags=[digLen(d).n,d.c===1?'deeper':d.c===2?'called home':'',jx?(jo?`with ${jx.n.name}, +3`:`waiting for ${jx.n.name}`):''].filter(Boolean).join(' · ');
    return `<li class="dig-run${back?' back':''}"><span><b>${esc(cap1(s.n))}</b><span class="hint">${back?'Back, with crates.':`Back in ${esc(fmtDur(d.t1-now))}.`} ${esc(tags)}</span>${ev?`<span class="hint dig-ev">${esc(ev.t)} (${ev.m>0?'+':'−'}${Math.abs(ev.m)})</span>`:''}</span>
      ${back?`<button type="button" class="btn" data-act="dig-open" data-i="${i}">Open the crates</button>`:half&&!d.c?`<span class="dig-ch"><button type="button" class="btn sm" data-act="dig-deep" data-i="${i}" title="Half as long again, and 3 higher">Dig deeper</button><button type="button" class="btn sm ghost" data-act="dig-home" data-i="${i}" title="Back now, 2 lower">Come home now</button></span>`:''}</li>`;}).join('');
  const lenSeg=`<span class="seg dig-len" role="group" aria-label="Length of the dig">${DIG_LEN.map((v,i)=>`<button type="button" class="seg-b${i===L?' on':''}" data-act="dig-len" data-v="${i}" aria-pressed="${i===L}">${esc(v.n)}</button>`).join('')}</span>`;
  const inv=S.digInv&&others.some(y=>y.id===S.digInv)?S.digInv:'';
  const invSel=others.length?`<label class="field dig-inv"><span class="cz-flab">Invite a nation to join (optional)</span><select class="input" id="dig-inv"><option value="">Dig alone</option>${others.map(y=>`<option value="${esc(y.id)}"${y.id===inv?' selected':''}>${esc(y.n.name)}</option>`).join('')}</select></label>`:'';
  const siteRow=(s,k)=>{const P=digPlan(n,k,L),pity=digPity(n,s.set);return `<li class="dig-site"><span class="dig-t"><span class="lbl">${'◆'.repeat(s.tier)}</span><b>${esc(cap1(s.n))}</b><span class="hint">${esc(cap1(s.d))}.</span>
      <span class="dig-m">${esc(costText(P.cost))} · ${esc(fmtDur(Math.round(s.h*DIG_LEN[L].h*3600e3)))} · ${P.missing?`${P.missing} artefact${P.missing===1?'':'s'} still to find here`:'nothing left to find here'} · you roll d20 + ${P.mod}${pity?` (${pity} from bad luck)`:''}</span></span>
    <button type="button" class="btn${P.why?' ghost':''}" data-act="dig-send" data-k="${k}"${P.why?` aria-disabled="true" title="${esc(P.why)}"`:''}>Send diggers</button></li>`;};
  const setCard=sid=>{const s=digSet(sid),h=digHeld(n,sid),Ln=s.items.length,[r1,r2]=digRew(sid),fresh=digOpenedAt(n,sid);
    const sites=DIG_SITES.map((v,k)=>[v,k]).filter(([v])=>v.set===sid);
    return `<section class="dig-col${fresh&&now-fresh<7*DAY?' fresh':''}"><h3 class="sub-h">${esc(s.n)} <span class="hint">${h} of ${Ln}</span>${fresh&&now-fresh<7*DAY?' <span class="chip">New trail</span>':''}</h3><p class="hint">${esc(s.d)}</p>
      <span class="bar dig-bar"><i style="width:${(h/Ln*100).toFixed(1)}%"></i><b style="left:50%"></b></span>
      <p class="hint">${h*2>=Ln?`Half found: ${r1} land credit${r1===1?'':'s'} earned.`:`${Math.ceil(Ln/2)-h} more for ${r1} land credit${r1===1?'':'s'};`} the whole collection brings ${r2} more. ${sc&&s.th===sc.k?`Your scholar adds ${DIG_SCH_MOD}.`:''}</p>
      <ul class="dig-sites">${sites.map(([v,k])=>siteRow(v,k)).join('')}</ul>
      <ul class="dig-miss">${s.items.map(a=>`<li class="${own[a.id]?'on':''}"><span aria-hidden="true">${colGlyph(a,!own[a.id],30)}</span><span><b>${own[a.id]?esc(colName(a,n)):'Still to find'}</b><span class="hint">${own[a.id]?esc(colFill(a.l,n)):esc(a.h)}</span></span></li>`).join('')}</ul></section>`;};
  /* joint dig invitations and gifts from other players */
  const invs=digInvites(now),gifts=digGiftsIn(now);
  const inbox=invs.length||gifts.length?`<section class="dig-inbox"><h3 class="sub-h">From other museums</h3><ul class="dig-runs">
    ${invs.map(v=>`<li class="dig-run"><span><b>${esc(v.x.n.name)}</b><span class="hint">invites your diggers to ${esc(DIG_SITES[v.d.s].n)}, back in ${esc(fmtDur(v.d.t1-now))}. Half the cost, and both crews roll 3 higher.</span></span><button type="button" class="btn sm" data-act="dig-join" data-id="${esc(v.x.id)}" data-t="${v.d.t0}">Join the dig</button></li>`).join('')}
    ${gifts.map(v=>`<li class="dig-run"><span aria-hidden="true">${colGlyph(COL_BY_ID[v.id],false,30)}</span><span><b>${esc(colName(COL_BY_ID[v.id],n))}</b><span class="hint">a spare from ${esc(v.x.n.name)}’s museum.</span></span><button type="button" class="btn sm" data-act="dig-take" data-id="${esc(v.x.id)}" data-t="${v.t}">Unpack it</button></li>`).join('')}
    </ul></section>`:'';
  /* spares */
  const spares=digList(n,'dgx'),pick=sel=>others.length?`<select class="input sm" id="${sel}" aria-label="Nation">${others.map(y=>`<option value="${esc(y.id)}">${esc(y.n.name)}</option>`).join('')}</select>`:'';
  const spareSec=spares.length?`<section class="dig-spares"><h3 class="sub-h">Spares <span class="hint">${spares.length}</span></h3><p class="hint">Finds your museum already has. Give one to another player’s museum (it counts for their collection), or sell it for ${DIG_SPARE_GOODS} goods.</p>
    ${others.length?`<label class="field"><span class="cz-flab">Send spares to</span>${pick('dig-to')}</label>`:''}
    <ul class="dig-runs">${spares.map((id,i)=>`<li class="dig-run"><span aria-hidden="true">${colGlyph(COL_BY_ID[id],false,30)}</span><span><b>${esc(colName(COL_BY_ID[id],n))}</b><span class="hint">${esc(COL_RAR[COL_BY_ID[id].r][0])}</span></span><span class="dig-ch">${others.length?`<button type="button" class="btn sm" data-act="dig-give" data-v="${esc(id)}">Give</button>`:''}<button type="button" class="btn sm ghost" data-act="dig-sell" data-v="${esc(id)}">Sell</button></span></li>`).join('')}</ul></section>`:'';
  const loanSec=others.length&&DIG_SETS.some(sid=>digHeld(n,sid))?`<p class="hint dig-loans">Finds can also go on loan to another player’s museum for a week, from the <button type="button" class="linkish" data-act="mu-hall" data-h="loans">Loans</button> hall.</p>`:'';
  /* the scholar */
  const schSec=`<section class="dig-sch"><h3 class="sub-h">Scholar</h3>${sc?`<p class="hint">${esc(cap1(DIG_SCH[sc.k].n))}, who ${esc(DIG_SCH[sc.k].d)}, works with your diggers until ${esc(fmtDate(sc.t))}: +${DIG_SCH_MOD} at every matching site.</p>`
    :`<p class="hint">Hire one specialist for a week (${esc(costText(DIG_SCH_COST))}): every dig in their field rolls ${DIG_SCH_MOD} higher.</p><div class="row">${Object.entries(DIG_SCH).map(([k,v])=>`<button type="button" class="btn sm ghost" data-act="dig-hire" data-v="${k}" title="${esc(cap1(v.d))}">${esc(cap1(v.n))}</button>`).join('')}</div>`}</section>`;
  /* the region's finds board */
  const all=digRegionFinds(),firsts=digFirsts(all),meFirst=Object.values(firsts).filter(v=>v.x.me);
  const board=all.length?`<section class="dig-board"><h3 class="sub-h">Finds in ${esc(REG.the)}</h3>${meFirst.length?`<p class="hint">First in the region to find ${esc(list(meFirst.map(v=>colIn(COL_BY_ID[v.id],n))))}.</p>`:''}
    <ul class="dig-runs">${all.slice(0,10).map(v=>{const a=COL_BY_ID[v.id],fst=firsts[v.id]&&firsts[v.id].x.id===v.x.id;return `<li class="dig-run r-${a.r}"><span aria-hidden="true">${colGlyph(a,false,26)}</span><span><b>${esc(v.x.me?'You':v.x.n.name)}</b> <span class="hint">unearthed ${esc(colIn(a,v.x.n))}, ${esc(COL_RAR[a.r][0].toLowerCase())}, ${esc(fmtDate(v.t))}${fst?' · first in the region':''}</span></span></li>`;}).join('')}</ul></section>`:'';
  const shelf=ret.length?`<details class="dig-shelf"><summary><h3 class="sub-h">Finished excavations <span class="hint">${ret.length} of ${DIG_SETS.length}</span></h3></summary><ul class="dig-miss">${ret.map(sid=>{const s=digSet(sid),[r1,r2]=digRew(sid),lg=s.items.find(a=>a.r==='l');return `<li class="on"><span aria-hidden="true">${colGlyph(lg||s.items[0],false,30)}</span><span><b>${esc(s.n)}</b><span class="hint">All ${s.items.length} on display in the Museum · ${r1+r2} land credits${digDoneAt(n,sid)?` · finished ${esc(fmtDate(digDoneAt(n,sid)))}`:''}</span></span></li>`;}).join('')}</ul></details>`:'';
  const left=DIG_SETS.length-ret.length-act.length;
  return `${c3Strip(S.nation,now)}${digReveal()}<div class="dig-top"><p>Field digs bring back the region’s past for your museum. In ${esc(REG.the)} the diggers work in ${esc(g[0])}: ${esc(g[1])}. ${slots>1?'Your Institute of Field Archaeology runs two digs at once.':'One dig at a time; an <b>Institute of Field Archaeology</b> in one of your cities allows two, and helps every roll.'}</p>
    ${out.length?`<ul class="dig-runs">${running}</ul>`:`<p class="hint">No dig is out.</p>`}</div>
    ${inbox}
    <h3 class="sub-h">Where to dig</h3><div class="dig-opts">${lenSeg}${invSel}</div>
    ${act.map(setCard).join('')||`<p class="hint">Every past of ${esc(REG.the)} is dug up and on display. The diggers are writing their memoirs.</p>`}
    ${left>0?`<p class="hint">${left} more past${left===1?'':'s'} wait${left===1?'s':''} beyond these: finish a collection and your diggers find the trail to the next.</p>`:''}
    ${schSec}${spareSec}${loanSec}${board}${shelf}`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="dig-"]');if(!el||!S.nation)return;const a=el.dataset.act,v=id=>(document.getElementById(id)||{}).value||'';
  if(a==='dig-send'){const inv=v('dig-inv');S.digInv=inv;digSend(+el.dataset.k,Number.isInteger(S.digLen)?S.digLen:1,inv);}
  else if(a==='dig-open')digOpen(+el.dataset.i);
  else if(a==='dig-deep')digChoose(+el.dataset.i,1);
  else if(a==='dig-home')digChoose(+el.dataset.i,2);
  else if(a==='dig-len'){S.digLen=clamp(+el.dataset.v||0,0,DIG_LEN.length-1);render();}
  else if(a==='dig-join')digJoin(el.dataset.id,+el.dataset.t);
  else if(a==='dig-take')digTake(el.dataset.id,+el.dataset.t);
  else if(a==='dig-give')digGiveSpare(el.dataset.v,v('dig-to'));
  else if(a==='dig-sell')digSellSpare(el.dataset.v);
  else if(a==='dig-hire')digHire(el.dataset.v);
  else if(a==='dig-rv-x'){S.digReveal=null;render();}});
HELP_EXT.push({k:'digs',t:'Field digs',body:()=>`<p>The Museum’s <b>Field digs</b> hall sends diggers to the sites of the region’s past. Two collections are open at a time, each with three sites; when one is complete it moves to the <b>Finished excavations</b> shelf and your diggers find the trail to the next, ten pasts in all, in an order of your nation’s own. A dig costs resources and comes back with an artefact, or with nothing much: a d20, helped by science, culture, the dig’s length (a quick look −3, a long expedition +3), a scholar of the right field (+3) and bad luck (+2 for every empty dig there, up to +10). Half way through you can dig deeper (+3, half as long again) or call the diggers home (−2). One dig in three meets something on the way. The first two collections bring 2 land credits at half way and 7 more when complete; the later ones 1 and 4. Invite another player to a joint dig (they pay half, both roll 3 higher), give or sell spare finds (or lend finds from the Loans hall), and see the region’s finds board. One dig at a time, or two with an Institute of Field Archaeology (one per nation), which also adds 2 to every roll.</p>`});

/* ── achievements for the later pasts ── */
const aDigDone=x=>{try{return DIG_SETS.filter(sid=>digDone(x.n,sid)).length;}catch(e){return 0;}};
const aDigC=(x,k)=>num0(((x.n&&x.n.dgc)||{})[k]);
achDef('mus','mus-dig-past3','s','Three Pasts','Complete three field dig collections.',3,aDigDone);
achDef('mus','mus-dig-past5','g','Five Pasts Uncovered','Complete five field dig collections.',5,aDigDone);
achDef('mus','mus-dig-pastall','p','The Whole Story','Complete every field dig collection, all ten pasts of the region.',DIG_SETS.length,aDigDone);
achDef('mus','mus-dig-leg3','g','Crowns, Pearls and Thrones','Find the legendary artefact of three field dig collections.',3,x=>{try{const own=colOwned(x.n);return DIG_SETS.filter(sid=>digSet(sid).items.some(a=>a.r==='l'&&own[a.id])).length;}catch(e){return 0;}});
achDef('mus','mus-dig-first','g','First in the Trench','Be the first nation in your region to find a legendary artefact on a field dig.',1,x=>{try{if(!x.me||!x.n||(S.mode==='world'&&!worldHeardAt))return 0;return achYes(Object.values(digFirsts(digRegionFinds(x.n))).some(v=>v.x.id===x.id));}catch(e){return 0;}},{fm:'bool'});
achDef('mus','mus-dig-joint','b','A Shared Trench','Dig together with another player on a joint field dig.',1,x=>aDigC(x,'j'));
achDef('mus','mus-dig-gift','b','Spare a Trowel','Give a spare find to another player’s museum.',1,x=>aDigC(x,'g'));
achDef('mus','mus-dig-deep','s','Deeper Still','Send your diggers deeper five times.',5,x=>aDigC(x,'d'));
achDef('mus','mus-dig-event','b','Things Happen on Digs','Bring back a dig that met something on the way.',1,x=>aDigC(x,'e'));

/* ───────── diplomatic gifts: a postcard, a banknote or the national dish, and a reply that comes later ─────────
   The sender keeps what it sent (n.gft: [{id, to, k, m, t}]) and the recipient keeps its replies (n.gfr: [{id, f, k,
   m, t}], id the gift's), each in its own record, so either side reads the other's to see the exchange. Messages are
   chosen from set phrases, never typed. A computer nation answers by itself a few hours later. Each side's goodwill
   is its own: sending raises the sender's, replying the replier's. Three gifts a day, one a day to any nation. */
const GF_KINDS={card:['A postcard','a postcard of {CAP}'],note:['A banknote','a crisp {C} banknote'],dish:['The national dish','a hamper of {DISH}']};
const GF_MSG=['With warm regards from {N}.','A small token of friendship. Do write back.','To our neighbours, with the compliments of the {L}.','Congratulations on your recent achievements.','An apology, of sorts.','For your museum, if it will have it.'];
const GF_REPLY=['Thank you! It now hangs in the {CAP} town hall.','Received with delight, and only slightly crumpled.','Much appreciated. Something is on its way back to you.','The {L} was moved, briefly, to tears.'];
const GF_DAY=3,GF_GW=3,GF_GW_TOP=15;
/* gifts warm relations, but only so far: beyond Warm, friendship has to be earned some other way */
const gfGw=v=>{v=v||0;return v>=GF_GW_TOP?v:Math.min(GF_GW_TOP,v+GF_GW);};
const gfId=()=>myId()+':'+Date.now().toString(36);
const gfToday=t=>new Date(t).toISOString().slice(0,10);
/* a gift is answerable for GF_KEEP: an older one waits for no thanks, and the reply to it may go. Replies are kept for as
   long, and up to GF_REPLIES_MAX of them: once only the last 40 were kept, and a gift answered before that came back as
   waiting for thanks (its sender's record keeps it until they send another gift) */
const GF_KEEP=60*DAY,GF_REPLIES_MAX=200;
function gfSent(n){return Array.isArray(n&&n.gft)?n.gft:[];}
function gfReplies(n){return Array.isArray(n&&n.gfr)?n.gfr:[];}
/* the gifts other nations sent me, with my reply if I gave one */
function gfIncoming(){
  const me=myId(),mine=new Map(gfReplies(S.nation).map(r=>[r.id,r])),out=[];
  const now=Date.now();
  for(const x of allNations())if(!x.me&&!x.npc)for(const g of gfSent(x.n))if(g.to===me&&now-g.t<GF_KEEP)out.push({...g,from:x,reply:mine.get(g.id)||null});
  return out.sort((a,b)=>b.t-a.t);
}
/* the gifts I sent, with the reply: a player's from its record, a computer nation's of its own accord */
function gfOutgoing(now){
  return gfSent(S.nation).map(g=>{const x=findNation(g.to);let reply=null;
    if(x&&x.npc){const at=g.t+(2+hash(g.id)%5)*3600e3;if(now>=at)reply={id:g.id,f:x.id,k:['card','note','dish'][hash(g.id+'k')%3],m:hash(g.id+'m')%GF_REPLY.length,t:at};}
    else if(x)reply=gfReplies(x.n).find(r=>r.id===g.id)||null;
    return {...g,x,reply};}).sort((a,b)=>b.t-a.t);
}
function gfWhyNot(to,now){
  const n=S.nation,x=findNation(to);if(!n||!x||x.me)return 'Choose another nation.';
  const today=gfToday(now),sent=gfSent(n).filter(g=>gfToday(g.t)===today);
  if(sent.length>=GF_DAY)return `You have sent ${GF_DAY} gifts today. More tomorrow.`;
  if(sent.some(g=>g.to===to))return `You have already sent ${x.n.name} a gift today.`;
  return '';
}
function gfSend(to,k,m){
  const now=Date.now(),why=gfWhyNot(to,now);if(why){toast(why);return;}
  if(!GF_KINDS[k]||!(m>=0&&m<GF_MSG.length))return;const x=findNation(to),n=clone(S.nation);
  n.gft=gfSent(n).filter(g=>now-g.t<GF_KEEP).concat({id:gfId(),to,k,m,t:now}).slice(-40);
  n.gw={...(n.gw||{})};n.gw[to]=alGiftGw(n.gw[to],to);
  commit(n);S.gfTo=null;render();toast(`${cap1(fill(GF_KINDS[k][1],S.nation))} is on its way to ${x.n.name}.${x.npc?' Computer nations usually answer within a few hours.':''}`);
}
function gfAnswer(id,k,m){
  const g=gfIncoming().find(x=>x.id===id);if(!g||g.reply||!GF_KINDS[k]||!(m>=0&&m<GF_REPLY.length))return;
  const now=Date.now(),n=clone(S.nation);n.gfr=gfReplies(n).filter(r=>now-r.t<GF_KEEP).concat({id,f:g.from.id,k,m,t:now}).slice(-GF_REPLIES_MAX);
  n.gw={...(n.gw||{})};n.gw[g.from.id]=alGiftGw(n.gw[g.from.id],g.from.id);
  commit(n);render();toast(`Your thanks, and ${fill(GF_KINDS[k][1],S.nation)}, are on their way to ${g.from.n.name}.`);
}
NORM_HOOKS.push((n,d)=>{
  const id=v=>typeof v==='string'&&v.length>0&&v.length<=200,tm=v=>typeof v==='number'&&isFinite(v)&&v>0;
  if(Array.isArray(d.gft))n.gft=d.gft.filter(g=>g&&id(g.id)&&id(g.to)&&GF_KINDS[g.k]&&Number.isInteger(g.m)&&g.m>=0&&g.m<GF_MSG.length&&tm(g.t)).slice(-40).map(g=>({id:g.id,to:g.to,k:g.k,m:g.m,t:g.t}));
  if(Array.isArray(d.gfr))n.gfr=d.gfr.filter(g=>g&&id(g.id)&&id(g.f)&&GF_KINDS[g.k]&&Number.isInteger(g.m)&&g.m>=0&&g.m<GF_REPLY.length&&tm(g.t)).slice(-GF_REPLIES_MAX).map(g=>({id:g.id,f:g.f,k:g.k,m:g.m,t:g.t}));
});
/* a gift as a small picture, made from the sender's own nation */
function gfArt(k,n){
  if(k==='note'){try{return `<span class="gf-art gf-note">${cuNoteSVG(n,cuOf(n),{mini:1})}</span>`;}catch(e){}}
  if(k==='dish')return `<span class="gf-art gf-dish" aria-hidden="true">${colGlyph({id:'_gf-dish',g:'plate',c:'#C9A227'},false,44)}<span>${esc(n.dish||'Fish stew')}</span></span>`;
  return `<span class="gf-art gf-card" aria-hidden="true"><span class="gf-cf">${flagSVG(n.flag,'')}</span><span class="gf-ct">Greetings from<br><b>${esc(n.capital||n.name)}</b></span></span>`;
}
function gfForm(x,now){
  const why=gfWhyNot(x.id,now),k=S.gfK||'card',m=S.gfM||0;
  return `<section class="section gf-send" aria-labelledby="gf-h"><h2 class="h2" id="gf-h">Send a gift</h2><p class="hint">A postcard, a banknote or a taste of ${esc(S.nation.dish||'the national dish')}. Your goodwill with ${esc(x.n.name)} rises by ${GF_GW}; ${x.npc?'computer nations reply within a few hours.':'they can send something back.'}</p>
    <div class="gf-kinds" role="group" aria-label="Gift">${Object.entries(GF_KINDS).map(([v,[l]])=>`<button type="button" class="gf-k${k===v?' on':''}" data-act="gf-k" data-v="${v}" aria-pressed="${k===v}">${gfArt(v,S.nation)}<span>${l}</span></button>`).join('')}</div>
    <label class="field"><span class="cz-flab">Message</span><select class="input" id="gf-m">${GF_MSG.map((t,i)=>`<option value="${i}"${i===m?' selected':''}>${esc(fill(t,S.nation))}</option>`).join('')}</select></label>
    <div class="row"><button type="button" class="btn" data-act="gf-send" data-id="${esc(x.id)}"${why?' disabled':''}>Send the gift</button>${why?`<span class="hint">${esc(why)}</span>`:''}</div></section>`;
}
vsAdd('gf',(x,now)=>!x||x.me||!S.nation||OBS?'':gfForm(x,now));
/* the Diplomacy page: what arrived, what to answer, and what came back */
function gfSection(now){
  const inc=gfIncoming(),out=gfOutgoing(now),wait=inc.filter(g=>!g.reply);if(!inc.length&&!out.length)return `<section class="section gf-sec"><h2 class="h2">Gifts</h2><p class="hint">Send a postcard, a banknote or the national dish from any nation’s page. Gifts and their replies appear here.</p></section>`;
  const card=(g,who,txt,right)=>`<li class="gf-li">${gfArt(g.k,who.n)}<span class="gf-b"><b>${nationLink(who.id,who.n.name,false)}</b><span>${esc(txt)}</span><span class="hint">${esc(fmtDate(g.t))}</span>${right||''}</span></li>`;
  const ans=g=>{const k=S.gfAk&&S.gfAk[g.id]||'card';return `<span class="gf-ans"><span class="seg gf-kinds sm" role="group" aria-label="Send back">${Object.entries(GF_KINDS).map(([v,[l]])=>`<button type="button" class="seg-b${k===v?' on':''}" data-act="gf-ak" data-id="${esc(g.id)}" data-v="${v}" aria-pressed="${k===v}">${l}</button>`).join('')}</span>
    <select class="input gf-am" data-id="${esc(g.id)}" aria-label="Reply">${GF_REPLY.map((t,i)=>`<option value="${i}">${esc(fill(t,S.nation))}</option>`).join('')}</select><button type="button" class="btn sm" data-act="gf-answer" data-id="${esc(g.id)}">Send thanks</button></span>`;};
  return `<section class="section gf-sec"><h2 class="h2">Gifts${wait.length?` <span class="chip">${wait.length} to answer</span>`:''}</h2>
    ${wait.length?`<h3 class="sub-h">Waiting for your thanks</h3><ul class="gf-l">${wait.map(g=>card(g,g.from,fill(GF_MSG[g.m],g.from.n),ans(g))).join('')}</ul>`:''}
    ${out.some(g=>g.reply&&g.x)?`<h3 class="sub-h">Replies</h3><ul class="gf-l">${out.filter(g=>g.reply&&g.x).slice(0,8).map(g=>card(g.reply,g.x,fill(GF_REPLY[g.reply.m],g.x.n))).join('')}</ul>`:''}
    ${out.some(g=>!g.reply&&g.x)?`<p class="hint">Still waiting for a reply from ${esc(list([...new Set(out.filter(g=>!g.reply&&g.x).map(g=>g.x.n.name))]))}.</p>`:''}
    ${inc.some(g=>g.reply)?`<h3 class="sub-h">Received</h3><ul class="gf-l gf-shelf">${inc.filter(g=>g.reply).slice(0,8).map(g=>card(g,g.from,fill(GF_MSG[g.m],g.from.n))).join('')}</ul>`:''}</section>`;
}
diplomacyView=(f=>function(now){return f.apply(this,arguments)+gfSection(now||Date.now());})(diplomacyView);
NOTIF_SOURCES.push((n,now)=>{if(!S.nation||n!==S.nation)return [];const out=[];
  for(const g of gfIncoming())if(!g.reply)out.push({t:g.t,k:'gift',kl:'Gifts',txt:`${g.from.n.name} sent you ${fill(GF_KINDS[g.k][1],g.from.n)}.`,go:'diplomacy'});
  for(const g of gfOutgoing(now))if(g.reply&&g.x)out.push({t:g.reply.t,k:'gift',kl:'Gifts',txt:`${g.x.n.name} replied to your gift: “${fill(GF_REPLY[g.reply.m],g.x.n)}”`,go:'diplomacy'});
  return out.slice(0,10);});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="gf-"]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='gf-k'){S.gfK=GF_KINDS[el.dataset.v]?el.dataset.v:'card';render();}
  else if(a==='gf-send'){const m=+(document.getElementById('gf-m')||{}).value||0;S.gfM=m;gfSend(el.dataset.id,S.gfK||'card',m);}
  else if(a==='gf-ak'){S.gfAk={...(S.gfAk||{}),[el.dataset.id]:el.dataset.v};render();}
  else if(a==='gf-answer'){const sel=document.querySelector(`.gf-am[data-id="${CSS.escape(el.dataset.id)}"]`);gfAnswer(el.dataset.id,(S.gfAk&&S.gfAk[el.dataset.id])||'card',+(sel&&sel.value)||0);}
});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='gf-m')S.gfM=+e.target.value||0;});
HELP_EXT.push({k:'gifts',t:'Diplomatic gifts',body:()=>`<p>From any nation’s page you can send a postcard of your capital, one of your banknotes or a hamper of your national dish, with a message chosen from a few set phrases. It raises your goodwill with that nation by ${GF_GW}. Players can thank you and send something back from their Diplomacy page; computer nations reply on their own within a few hours. Up to ${GF_DAY} gifts a day, and one a day to the same nation.</p>`});

/* ───────── Supply Caches: materials sent to another player, with a message (14 November 2026) ─────────
   From a player's nation page, a Registered Nation (a linked sign-in, never a guest: scLinked) sends a Supply
   Cache: up to SC_RULES.max materials in any mix from the stockpile, with a message, up to SC_RULES.day caches a UTC day (functions/supply-rules.js holds the server's copy of the rules;
   test/supply.test.mjs keeps the two in step). The commit takes the materials and lists the cache in n.scx
   [{id, to, r, t, k}] (the shared half: the server reads it there, as it reads alliance pledges); scSend
   (functions/supply.js, a civic op) then files it as supply/{uid}_{id} with the message, which is kept only there,
   never in the record. k=1 once it is filed; a cache the server refuses for good (SC_BACK) comes back to the stockpile.
   The recipient's game listens for the caches addressed to it (SC.in) and shows them on the Diplomacy page's Gifts tab,
   in the bell and on the menu; scOpen marks one opened, and the contents are paid at that first opening (n.sco,
   the private half, keeps the ids paid), or at a later one while the saved record does not list it as paid (scOpen's
   pay, for SC_RULES.pay after the opening: the answer to the first opening lost on the way back, scUnpaid). Tallies for the achievements: scs caches sent, scq materials sent, scfull,
   scmix, scmsg, scday (a day's every cache), sct:<uid> the nations sent to, sco caches opened, scf:<uid> the nations
   received from, scmut a cache to a nation that sent one (or from one sent to). */
const SC_RULES={res:['food','timber','iron','oil','goods'],day:3,max:300,msg:200,age:86400000,old:604800000,keep:2592000000,sponsor:1,sponsorMs:1209600000,pay:604800000};
const SC_ID=/^[a-z0-9]{6,16}$/,SC_DOC=/^[\w-]{1,128}_[a-z0-9]{6,16}$/,SC_KEYS=20;
/* the server's refusals that are final: the cache's materials come back */
const SC_BACK=new Set(['registration_required','sc_young','sc_day','sc_bad','sc_target','sc_old']);
/* only a Registered Nation (a linked sign-in, never a guest) sends caches, as the server checks (eligibility); any nation receives them */
const SC_LINK='Supply Caches are sent by Registered Nations. Link a sign-in account in your account menu to send them; guests can still receive them.';
function scLinked(){try{if(civicRegistered())return true;}catch(e){}return !!S.google;}
const SC={in:new Map(),out:new Map(),inReady:false,uid:'',unIn:null,unOut:null,busy:'',dlg:null,ask:{},tries:{},waited:new Set(),m:{},got:null,crate:'',crateBusy:false,crateBack:null};
const scDay=t=>Math.floor(t/DAY);
function scContents(r,max){max=max||SC_RULES.max;if(!r||typeof r!=='object'||Array.isArray(r))return null;const o={};let t=0;for(const [k,v] of Object.entries(r)){if(!SC_RULES.res.includes(k)||!Number.isInteger(v)||v<0||v>max)return null;if(v){o[k]=v;t+=v;}}return t>0&&t<=max?o:null;}
/* an alliance's grant from its treasury (alliance roles, 4 December 2026) holds more: functions/supply-rules.js SC_AL_MAX */
const SC_AL_MAX=1200;
const scTotal=r=>Object.values(r||{}).reduce((s,v)=>s+(Number(v)||0),0);
function scSent(n){return Array.isArray(n&&n.scx)?n.scx:[];}
function scPaid(n){return Array.isArray(n&&n.sco)?n.sco:[];}
function scToday(n,now){const d=scDay(now);return scSent(n).filter(e=>scDay(e.t)===d).length;}
/* to: a recruit of this nation's for SC_RULES.sponsorMs after it joined gets SC_RULES.sponsor more (rcSponsoring) */
const scSponsor=(to,now)=>!!to&&typeof rcSponsoring==='function'&&rcSponsoring(to,now);
const scDayFor=(to,now)=>SC_RULES.day+(scSponsor(to,now)?SC_RULES.sponsor:0);
function scLeft(n,now,to){return Math.max(0,scDayFor(to,now)-scToday(n,now));}
const scNextDay=now=>(scDay(now)+1)*DAY;
const scHave=(st,k)=>Math.floor(num0(st[k])+1e-6);
function scItems(r){return SC_RULES.res.filter(k=>r&&r[k]).map(k=>`<span class="sc-it">${resIco(k)}<b>${fmt0(r[k])}</b> ${esc(resName(k))}</span>`).join('');}
function scFrom(c){const x=findNation(c.f);return x?x.n.name:c.fn;}
/* when the nation may first send one: the server's own reckoning of its age (the civic state's readyAt, a day after its
   founding), else the record's founding */
function scReadyAt(n){const a=S.civic&&S.civic.account,r=a?Number(a.readyAt):0;if(r>0)return r;const f=Number(n&&n.founded)||0;return f>0?f+SC_RULES.age:0;}
/* why this nation cannot send a cache to id now, or '' */
function scWhyNot(id,now){
  const n=S.nation,x=id?findNation(id):null;
  if(!n||!x||x.me||x.npc)return 'Supply Caches go to other players’ nations.';
  if(OBS)return obsWord()+': nothing can be sent.';
  if(S.mode!=='world')return 'Supply Caches need the online game.';
  if(PV||tabPassive)return 'Nothing can be sent from this tab.';
  if(!scLinked())return SC_LINK;
  const ready=scReadyAt(n);
  if(now<ready)return `Your nation can send Supply Caches a day after its founding: from ${fmtTime(ready)}${scDay(ready)!==scDay(now)?' tomorrow':''}.`;
  if(!scLeft(n,now,id))return `You have sent ${scDayFor(id,now)} Supply Caches today. More from ${fmtTime(scNextDay(now))}, when the day ends (midnight UTC).`;
  return '';
}
/* the message waits on this device until the cache is filed (it never goes into the nation's record) */
const scMsgKey=()=>'edictum.sc.m.'+(S.uid||'');
function scMsgs(){try{const o=JSON.parse(localStorage.getItem(scMsgKey())||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch(e){return {};}}
function scMsgSet(id,m){if(m)SC.m[id]=m;else delete SC.m[id];try{const o=scMsgs();if(m)o[id]=m;else delete o[id];localStorage.setItem(scMsgKey(),JSON.stringify(o));}catch(e){}}
function scMsgOf(id){const v=SC.m[id]||scMsgs()[id];return typeof v==='string'?v.slice(0,SC_RULES.msg):'';}
const scMsgClean=s=>String(s||'').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,SC_RULES.msg);

/* commit() keeps only the stock it can account for, so caches are packed, given back and paid inside a commit hook:
   m._sc {id, to, r} packs one, m._sck [{id, m}] marks those the server filed, m._scb the id of one to give back, and
   m._scp {id, r, f} pays one opened (what fitted is left in SC.got) */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];now=now||Date.now();
  const s=n._sc,ok=n._sck,b=n._scb,p=n._scp;delete n._sc;delete n._sck;delete n._scb;delete n._scp;
  const T=()=>n.tly&&typeof n.tly==='object'?n.tly:{};
  const bumpKey=(pre,id)=>{if(!(pre+id in T())&&Object.keys(T()).filter(k=>k.startsWith(pre)).length>=SC_KEYS)return;gbBump(n,pre+id,1,now);};
  if(s&&typeof s==='object'&&typeof s.id==='string'&&SC_ID.test(s.id)&&typeof s.to==='string'&&s.to&&!scSent(n).some(e=>e.id===s.id)){
    const r=scContents(s.r),st=stockNow(n,now);
    if(r&&Object.keys(r).every(k=>num0(st[k])+1e-6>=r[k])){for(const k of Object.keys(r))st[k]=num0(st[k])-r[k];n.stock=roundStock(st);n.stockAt=now;n.scx=scSent(n).concat({id:s.id,to:s.to,r,t:now});}
  }
  if(Array.isArray(ok))for(const o of ok){
    const e=o&&scSent(n).find(x=>x.id===o.id);if(!e||e.k)continue;
    const day=scDay(e.t),before=scSent(n).filter(x=>x.k&&scDay(x.t)===day).length,q=scTotal(e.r);
    n.scx=scSent(n).map(x=>x.id===e.id?{...x,k:1}:x);
    gbBump(n,'scs',1,now);gbBump(n,'scq',q,now);
    if(q>=SC_RULES.max)gbBump(n,'scfull',1,now);
    if(SC_RULES.res.every(k=>e.r[k]>0))gbBump(n,'scmix',1,now);
    if(o.m)gbBump(n,'scmsg',1,now);
    if(before===SC_RULES.day-1)gbBump(n,'scday',1,now);
    if(T()['scf:'+e.to]>0)gbBump(n,'scmut',1,now);
    bumpKey('sct:',e.to);
  }
  if(typeof b==='string'){const e=scSent(n).find(x=>x.id===b&&!x.k);
    if(e){const st=stockNow(n,now);for(const [k,v] of Object.entries(e.r))st[k]=stockLimit(n,k,num0(st[k])+v,st[k]);n.stock=roundStock(st);n.stockAt=now;n.scx=scSent(n).filter(x=>x.id!==b);}}
  if(p&&typeof p==='object'&&typeof p.id==='string'&&SC_DOC.test(p.id)&&!scPaid(n).includes(p.id)){
    const r=scContents(p.r,p.al?SC_AL_MAX:0)||{},st=stockNow(n,now),got={};
    for(const [k,v] of Object.entries(r)){const was=num0(st[k]);st[k]=stockLimit(n,k,was+v,st[k]);got[k]=Math.max(0,Math.round((num0(st[k])-was)*10)/10);}
    n.stock=roundStock(st);n.stockAt=now;n.sco=scPaid(n).concat(p.id).slice(-200);
    gbBump(n,'sco',1,now);
    if(typeof p.f==='string'&&p.f){if(T()['sct:'+p.f]>0)gbBump(n,'scmut',1,now);bumpKey('scf:',p.f);}
    SC.got=got;
  }
  /* filed caches stay until their day is over (the day's count reads them); one not filed stays until it is, or gives up */
  if(Array.isArray(n.scx)){const d=scDay(now);n.scx=n.scx.filter(e=>!(e.k&&scDay(e.t)<d)&&now-e.t<SC_RULES.keep).slice(-40);if(!n.scx.length)delete n.scx;}
  return [];
});
NORM_HOOKS.push((n,d)=>{
  const tm=v=>typeof v==='number'&&isFinite(v)&&v>0,uid=v=>typeof v==='string'&&/^[\w-]{1,128}$/.test(v);
  if(d&&Array.isArray(d.scx)){const a=d.scx.filter(e=>e&&typeof e.id==='string'&&SC_ID.test(e.id)&&uid(e.to)&&tm(e.t)&&scContents(e.r)).slice(-40).map(e=>({id:e.id,to:e.to,r:scContents(e.r),t:e.t,...(e.k===1?{k:1}:{})}));if(a.length)n.scx=a;else delete n.scx;}else delete n.scx;
  if(d&&Array.isArray(d.sco)){const a=[...new Set(d.sco.filter(v=>typeof v==='string'&&SC_DOC.test(v)))].slice(-200);if(a.length)n.sco=a;else delete n.sco;}else delete n.sco;
});

/* filing a packed cache: once the save that took its materials is in, the server files it (or refuses it). 'sent',
   'wait' (ask again later) or 'back:<why>' (refused for good, its materials given back) */
async function scFile(id,soon){
  const e=scSent(S.nation).find(x=>x.id===id);if(!e)return 'gone';if(e.k)return 'sent';
  if(soon){try{saveSoon();await flushNow();}catch(err){}}
  if(remoteDirty||remoteBusy||saveFailed)return 'wait';
  const m=scMsgOf(id);
  try{await alReq({op:'scSend',id,m});}
  catch(err){const c=err&&err.details&&err.details.code||'';
    if(SC_BACK.has(c)){const n=clone(S.nation);n._scb=id;commit(n);scMsgSet(id,'');scPaint();return 'back:'+((err&&err.message)||'');}
    return 'wait';}
  const n=clone(S.nation);n._sck=[{id,m:!!m}];commit(n);scMsgSet(id,'');scRecount();scPaint();return 'sent';
}
/* the achievements read the tallies at the next commit (their hook runs before this section's): one at once */
function scRecount(){setTimeout(()=>{try{if(S.nation&&!OBS)commit(clone(S.nation));}catch(e){}},60);}
/* a cache still to file is asked about again a little later each time */
function scTick(){
  const n=S.nation;if(!n||OBS||PV||tabPassive||S.mode!=='world'||!S.db||SC.busy)return;const now=Date.now();
  const e=scSent(n).find(x=>!x.k&&now>=(SC.ask[x.id]||0));if(!e)return;
  const k=(SC.tries[e.id]||0)+1;SC.tries[e.id]=k;SC.ask[e.id]=now+Math.min(30*60e3,20000*k);
  SC.busy=e.id;
  scFile(e.id,false).then(r=>{
    if(r.startsWith('back:'))toast(`Your Supply Cache to ${nameOf(e.to)} could not be sent: ${r.slice(5)} Its materials are back in your stockpile.`);
    else if(r==='sent'&&SC.waited.has(e.id)){SC.waited.delete(e.id);toast(`Your Supply Cache is on its way to ${nameOf(e.to)}.`);}
  }).catch(()=>{}).finally(()=>{SC.busy='';});
}
setInterval(()=>{try{scTick();}catch(e){}try{scUnpaidNote();}catch(e){}},10000);

/* the caches sent to this nation and by it, as the server keeps them */
function scNorm(id,d){
  if(!SC_DOC.test(id)||!d||typeof d.f!=='string'||typeof d.to!=='string')return null;
  const s=(v,m)=>typeof v==='string'?v.slice(0,m):'',n=v=>typeof v==='number'&&isFinite(v)?v:0;
  const al=d.al&&typeof d.al==='object'&&typeof d.al.aid==='string'?{aid:s(d.al.aid,128),by:s(d.al.by,128),k:s(d.al.k,2)}:null;
  return {id,f:d.f,fn:s(d.fn,80)||'A nation',to:d.to,tn:s(d.tn,80)||'A nation',r:scContents(d.r,al?SC_AL_MAX:0)||{},q:n(d.q),m:s(d.m,SC_RULES.msg),t:n(d.t),x:n(d.x),o:n(d.o),...(al?{al}:{})};
}
function scStop(){for(const k of ['unIn','unOut'])if(SC[k]){try{SC[k]();}catch(e){}SC[k]=null;}SC.in=new Map();SC.out=new Map();SC.inReady=false;}
function scConnect(){if(hmQuiet())return;
  if(!S.db||S.mode!=='world'||OBS||!S.uid)return;const me=S.uid;if(SC.uid===me&&SC.unIn)return;
  scStop();SC.uid=me;const now=Date.now(),take=qs=>{const m=new Map();for(const d of qs.docs){try{const c=scNorm(d.id,d.data()||{});if(c)m.set(d.id,c);}catch(e){}}return m;};
  try{SC.unIn=S.db.collection('supply').where('to','==',me).where('x','>',now).as('supply.in').onSnapshot(qs=>{SC.in=take(qs);SC.inReady=true;scArrived();scPaint();},()=>{SC.inReady=true;});}catch(e){}
  try{SC.unOut=S.db.collection('supply').where('f','==',me).where('x','>',now).as('supply.out').onSnapshot(qs=>{SC.out=take(qs);scPaint();},()=>{});}catch(e){}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{scConnect();}catch(e){}return r;})(connect);
/* and after a save, in case the account changed or the first connect came before it was known */
window.addEventListener('edictum:saved',()=>{try{scConnect();}catch(e){}});
function scPaint(){try{NVX.ver++;}catch(e){}if(S.view==='diplomacy'&&!(typeof alTyping==='function'&&alTyping()))quietRender();}
/* the caches waiting to be opened */
function scWaiting(now){const n=S.nation;if(!n)return [];now=now||Date.now();const paid=scPaid(n);return [...SC.in.values()].filter(c=>!c.o&&c.x>now&&!paid.includes(c.id)).sort((a,b)=>b.t-a.t);}
/* the caches opened whose contents never reached this nation: the answer to the opening was lost on the way back (a
   connection that dropped; Zatra, 23 Nov 2026), so the game never paid them. They wait under "Not received yet" for
   SC_RULES.pay after the opening, which the server pays as well (scOpen's pay): those opened since this nation's founding,
   not the one being opened this moment. late: only those opened over SC_GRACE ago, for the notices and counts (on another
   of the player's devices, the save that lists one as paid takes a few seconds to arrive) */
const SC_GRACE=60000;
function scUnpaid(now,late){const n=S.nation;if(!n)return [];now=now||Date.now();const paid=scPaid(n),f=Number(n.founded)||0;
  return [...SC.in.values()].filter(c=>c.o&&c.x>now&&!paid.includes(c.id)&&now-c.o<SC_RULES.pay&&c.o>=f&&!(SC.crateBusy&&SC.crate===c.id)&&(!late||now-c.o>SC_GRACE)).sort((a,b)=>b.o-a.o);}
/* a notice, once for each, that one did not arrive */
function scUnpaidNote(){
  const me=S.uid;if(!me||!S.nation||OBS||PV||tabPassive||S.mode!=='world'||!SC.inReady)return;const k='edictum.sc.unpaid.'+me;let seen=[];
  try{seen=JSON.parse(localStorage.getItem(k)||'[]');}catch(e){}if(!Array.isArray(seen))seen=[];
  const fresh=scUnpaid(Date.now(),true).filter(c=>!seen.includes(c.id));if(!fresh.length)return;
  try{localStorage.setItem(k,JSON.stringify(seen.concat(fresh.map(c=>c.id)).slice(-100)));}catch(e){}
  toast({m:fresh.length===1?`The materials in ${scFrom(fresh[0])}’s Supply Cache did not reach your stores when it was opened. Collect them on the Gifts tab.`:`${fresh.length} Supply Caches you opened did not reach your stores. Collect them on the Gifts tab.`,go:{v:'diplomacy',l:fresh.length===1?'Collect the cache':'Collect the caches'}});
  scPaint();
}
/* a cache that arrived since this device last looked: a notice */
function scArrived(){
  const me=S.uid;if(!me||!S.nation||OBS)return;const k='edictum.sc.seen.'+me;let seen=[];
  try{seen=JSON.parse(localStorage.getItem(k)||'[]');}catch(e){}if(!Array.isArray(seen))seen=[];
  const fresh=scWaiting(Date.now()).filter(c=>!seen.includes(c.id));if(!fresh.length)return;
  try{localStorage.setItem(k,JSON.stringify(seen.concat(fresh.map(c=>c.id)).slice(-100)));}catch(e){}
  toastNews({m:fresh.length===1?`${scFrom(fresh[0])} sent you a Supply Cache of ${fmt0(fresh[0].q)} materials.`:`${fresh.length} Supply Caches have arrived for you.`,go:{v:'diplomacy',l:'Open the cache'}});
}

/* ── sending: a dialog over the page (the page's redraws leave it alone) ── */
function scDlgClose(){const o=document.getElementById('sc-dlg');if(o)o.remove();const b=SC.dlg&&SC.dlg.back;SC.dlg=null;if(b&&document.contains(b))try{b.focus({preventScroll:true});}catch(e){}}
function scDlgShow(to){
  const now=Date.now(),why=scWhyNot(to,now);if(why){toast(why);return;}
  if(document.getElementById('sc-dlg'))scDlgClose();
  const x=findNation(to),n=S.nation,st=stockNow(n,now);
  SC.dlg={to,q:{},m:'',back:document.activeElement};
  const rows=SC_RULES.res.map(k=>{const have=scHave(st,k),off=have<1?' disabled':'';
    return `<div class="sc-rq"><label for="sc-q-${k}" class="sc-rl">${resIco(k)}<span><b>${esc(cap1(resName(k)))}</b><span class="hint">You have ${fmt0(have)}</span></span></label><input type="number" class="input sc-in" id="sc-q-${k}" data-k="${k}" min="0" max="${Math.min(have,SC_RULES.max)}" step="1" inputmode="numeric" placeholder="0"${off}><button type="button" class="linkish small" data-sc-max="${k}"${off}>Max</button></div>`;}).join('');
  const o=document.createElement('div');o.id='sc-dlg';o.className='m50-bg sc-bg';
  o.innerHTML=`<div class="m50 sc-dlg" role="dialog" aria-modal="true" aria-labelledby="scd-h"><p class="eyebrow">Supply Cache</p>
    <h2 class="h2" id="scd-h">Send a Supply Cache to ${esc(x.n.name)}</h2>
    <p class="hint">Up to ${SC_RULES.max} materials in any mix, taken from your stockpile. ${scLeft(n,now,to)} of ${scDayFor(to,now)} caches left today${scSponsor(to,now)?', one more as their sponsor':''}.</p>
    <div class="sc-rows">${rows}</div>
    <div class="sc-meter" aria-hidden="true"><span id="sc-bar"></span></div><p class="sc-tot" aria-live="polite"><b id="sc-tot">0</b> of ${SC_RULES.max} materials</p>
    <label class="field sc-mf"><span class="cz-flab">Message (optional)</span><textarea class="input" id="sc-m" rows="3" maxlength="${SC_RULES.msg}" placeholder="A few words for ${esc(x.n.name)}"></textarea><span class="hint sc-mc" id="sc-mc">0 / ${SC_RULES.msg}</span></label>
    <p class="hint sc-why" id="sc-why" role="alert"></p>
    <div class="row sc-row"><button type="button" class="btn" id="sc-send" disabled>Send the cache</button><button type="button" class="btn ghost" id="sc-cancel">Cancel</button></div></div>`;
  document.body.appendChild(o);
  const f=o.querySelector('.sc-in:not([disabled])')||document.getElementById('sc-m');if(f)f.focus();
}
function scDlgRead(){
  const D=SC.dlg;if(!D)return null;const q={};
  for(const k of SC_RULES.res){const el=document.getElementById('sc-q-'+k),v=el?Math.floor(Number(el.value)||0):0;q[k]=Number.isFinite(v)?Math.max(0,v):0;}
  const m=document.getElementById('sc-m');D.q=q;D.m=m?m.value:'';return D;
}
function scDlgSync(){
  const D=scDlgRead();if(!D||!S.nation)return;const now=Date.now(),st=stockNow(S.nation,now),t=scTotal(D.q);
  const tot=document.getElementById('sc-tot'),bar=document.getElementById('sc-bar'),btn=document.getElementById('sc-send'),why=document.getElementById('sc-why'),mc=document.getElementById('sc-mc');
  if(tot)tot.textContent=fmt0(t);
  if(bar){bar.style.width=Math.min(100,t/SC_RULES.max*100)+'%';bar.classList.toggle('over',t>SC_RULES.max);}
  if(mc)mc.textContent=(D.m||'').length+' / '+SC_RULES.msg;
  const short=SC_RULES.res.filter(k=>D.q[k]>scHave(st,k));
  const w=t>SC_RULES.max?`That is ${fmt0(t-SC_RULES.max)} over the limit of ${SC_RULES.max} materials.`:short.length?`You have only ${list(short.map(k=>fmt0(scHave(st,k))+' '+resName(k)))}.`:scWhyNot(D.to,now);
  if(why&&!SC.busy)why.textContent=w;
  if(btn&&!SC.busy)btn.disabled=!!w||t<1;
}
function scMax(k){
  const el=document.getElementById('sc-q-'+k),D=scDlgRead();if(!el||!D)return;
  const have=scHave(stockNow(S.nation,Date.now()),k),rest=SC_RULES.max-(scTotal(D.q)-D.q[k]);
  el.value=String(Math.max(0,Math.min(have,rest)));scDlgSync();try{el.focus();}catch(e){}
}
async function scSendNow(){
  const D=scDlgRead();if(!D||SC.busy)return;const now=Date.now(),why=scWhyNot(D.to,now),r=scContents(D.q);
  const say=t=>{const w=document.getElementById('sc-why');if(w)w.textContent=t;};
  if(why){say(why);return;}
  if(!r){say(`Put 1 to ${SC_RULES.max} materials in the cache.`);return;}
  const st=stockNow(S.nation,now);if(Object.keys(r).some(k=>num0(st[k])+1e-6<r[k])){scDlgSync();return;}
  const id=now.toString(36)+Math.random().toString(36).slice(2,6).padEnd(4,'0'),m=scMsgClean(D.m),to=D.to,nm=nameOf(to),q=scTotal(r);
  if(m)scMsgSet(id,m);
  const n=clone(S.nation);n._sc={id,to,r};commit(n);
  if(!scSent(S.nation).some(e=>e.id===id)){scMsgSet(id,'');say('The cache could not be packed. Try again.');return;}
  SC.busy=id;const btn=document.getElementById('sc-send');if(btn){btn.disabled=true;btn.textContent='Sending…';}say('');
  let res='wait';try{res=await scFile(id,true);}catch(e){}finally{SC.busy='';}
  scDlgClose();render();
  if(res==='sent')toast({m:`Your Supply Cache of ${fmt0(q)} materials is on its way to ${nm}.`,p:1});
  else if(res.startsWith('back:'))toast({m:`Your Supply Cache could not be sent: ${res.slice(5)} Its materials are back in your stockpile.`,p:1});
  else{SC.waited.add(id);toast({m:`Your Supply Cache to ${nm} is packed. It goes as soon as your nation is saved.`,p:1});}
  try{window.edictumStat&&window.edictumStat('supply_cache',{q});}catch(e){}
}

/* ── receiving: a crate to open, over the page ── */
function scCrateClose(){const o=document.getElementById('sc-crate');if(o)o.remove();SC.crate='';const b=SC.crateBack;SC.crateBack=null;if(b&&document.contains(b))try{b.focus({preventScroll:true});}catch(e){}}
/* what would not fit in the stores */
function scRoomNote(c){
  const n=S.nation,now=Date.now();let cap=0;try{cap=stockCap(n,now);}catch(e){return '';}
  const st=stockNow(n,now),tight=Object.entries(c.r).filter(([k,v])=>num0(st[k])+v>cap+1e-6);if(!tight.length)return '';
  return `Your stores have room for only ${list(tight.map(([k])=>fmt0(Math.max(0,Math.floor(cap-num0(st[k]))))+' more '+resName(k)))}, so the rest would be lost. The cache waits until ${fmtDate(c.x)}: spend some first, or open it now.`;
}
function scCrateShow(id){
  const c=SC.in.get(id);if(!c||!S.nation)return;if(document.getElementById('sc-crate'))scCrateClose();
  SC.crate=id;SC.crateBack=document.activeElement;
  const room=scRoomNote(c),o=document.createElement('div');o.id='sc-crate';o.className='m50-bg sc-bg';
  o.innerHTML=`<div class="m50 sc-crate" role="dialog" aria-modal="true" aria-labelledby="scc-h"><p class="eyebrow">Supply Cache</p>
    <h2 class="h2" id="scc-h">From ${esc(scFrom(c))}</h2><p>${fmt0(c.q)} materials, sent ${esc(rel(c.t))}.${c.o?` You opened it ${esc(rel(c.o))}, but they did not reach your stores.`:''}</p>
    <button type="button" class="sc-box" id="scc-box" aria-label="${c.o?'Collect the cache':'Open the cache'}"><span class="sc-body"><span class="sc-stencil">Supply</span></span><span class="sc-lid"></span></button>
    <p class="hint m50-tap">${c.o?'Click the crate to collect them':'Click the crate to open it'}</p>${room?`<p class="hint sc-room m50-tap">${esc(room)}</p>`:''}
    <p class="hint sc-cerr" id="scc-err" role="alert"></p>
    <div class="m50-got"><div class="sc-items" id="scc-items"></div><div id="scc-note"></div>
      <div class="row sc-row"><button type="button" class="btn" id="scc-ok">Done</button>${findNation(c.f)?`<button type="button" class="btn ghost" id="scc-thank" data-act="dm-open" data-id="${esc(c.f)}">Write back</button>`:''}</div></div>
    <button type="button" class="linkish small m50-later" id="scc-later">Later</button></div>`;
  document.body.appendChild(o);document.getElementById('scc-box').focus();
}
async function scCrateOpen(){
  const id=SC.crate,c=SC.in.get(id),o=document.getElementById('sc-crate');if(!c||!o||SC.crateBusy||o.classList.contains('open'))return;
  const err=document.getElementById('scc-err');if(err)err.textContent='';
  if(OBS||S.mode!=='world'){if(err)err.textContent='Supply Caches need the online game.';return;}
  /* a tab that plays nothing commits nothing, so it would mark the cache opened and pay nothing */
  if(PV||tabPassive){if(err)err.textContent='Nothing can be opened from this tab.';return;}
  SC.crateBusy=true;o.classList.add('busy');let res=null;
  try{res=await alReq({op:'scOpen',id});}catch(e){const el=document.getElementById('scc-err');if(el)el.textContent=alErrText(e);}
  finally{SC.crateBusy=false;o.classList.remove('busy');}
  if(!res||!res.ok)return;
  /* paid at the first opening, and at a later one the server says never reached the saved record (pay: the answer to an
     earlier opening was lost on the way back); this nation's own list of those paid (sco) keeps it to once */
  const r=scContents(res.r,c.al?SC_AL_MAX:0)||c.r,pay=res.first||res.pay===true;let got=null;
  if(pay&&!scPaid(S.nation).includes(id)){
    SC.got=null;const n=clone(S.nation);n._scp={id,r,f:res.f||c.f,...(c.al?{al:1}:{})};commit(n);got=SC.got;SC.got=null;scRecount();try{saveSoon();}catch(e){}
    try{window.edictumStat&&window.edictumStat(res.first?'supply_cache_open':'supply_cache_collect',{q:scTotal(r)});}catch(e){}
  }
  const had=scPaid(S.nation).includes(id);
  const live=SC.in.get(id);if(live)live.o=res.o||Date.now();
  const box=document.getElementById('sc-crate');if(!box)return;
  const lost=got?Object.entries(r).filter(([k,v])=>num0(got[k])+1e-6<v):[];
  /* a "+" only for what went into the stores: an opening that paid nothing shows what the cache held, set apart */
  document.getElementById('scc-items').innerHTML=Object.entries(r).map(([k,v])=>`<div${got?'':' class="sc-was"'}>${resIco(k)}<b>${got?'+'+fmtAmt(num0(got[k])):fmtAmt(v)}</b><small>${esc(resName(k))}</small></div>`).join('');
  document.getElementById('scc-note').innerHTML=(res.m?`<blockquote class="sc-note"><p>${esc(res.m)}</p><footer>${esc(scFrom(c))}</footer></blockquote>`:'')
    +(lost.length?`<p class="hint">Your stores were full: ${esc(list(lost.map(([k,v])=>fmt0(Math.round(v-num0(got[k])))+' '+resName(k))))} did not fit.</p>`:'')
    +(got?'':pay&&!had?'<p class="hint">Its materials could not be added in this tab. They wait on the Gifts tab, under Not received yet.</p>'
      :`<p class="hint">This cache was opened before${res.o?', on '+esc(fmtDate(res.o)):''}${had?', and its materials went into your stores then':''}.</p>`);
  box.classList.add('open');const l=document.getElementById('scc-later');if(l)l.remove();
  for(let i=0;i<18;i++){const cf=document.createElement('i');cf.className='m50-cf';cf.style.cssText=`--x:${Math.round(Math.random()*280-140)}px;--y:${Math.round(-70-Math.random()*150)}px;--r:${Math.round(Math.random()*720)}deg;background:${['#A8763E','#E2B13C','#7D8A99','#5A6BD6','#C0567A'][i%5]}`;box.querySelector('.m50').appendChild(cf);}
  setTimeout(()=>{const b=document.getElementById('scc-ok');if(b)b.focus();},650);
  scPaint();
}
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-act="sc-send-open"],[data-act="sc-crate"],#scc-box,#scc-ok,#scc-later,#scc-thank,#sc-send,#sc-cancel,[data-sc-max]');
  if(!t){if(e.target&&e.target.id==='sc-dlg'&&!SC.busy)scDlgClose();else if(e.target&&e.target.id==='sc-crate'&&!SC.crateBusy){scCrateClose();quietRender();}return;}
  if(t.dataset.act==='sc-send-open')scDlgShow(t.dataset.id);
  else if(t.dataset.act==='sc-crate')scCrateShow(t.dataset.id);
  else if(t.id==='scc-box')scCrateOpen();
  else if(t.id==='scc-ok'||t.id==='scc-later'||t.id==='scc-thank'){SC.crateBack=null;scCrateClose();if(t.id!=='scc-thank')quietRender();}
  else if(t.id==='sc-send')scSendNow();
  else if(t.id==='sc-cancel'){if(!SC.busy)scDlgClose();}
  else if(t.dataset.scMax)scMax(t.dataset.scMax);
});
document.addEventListener('input',e=>{if(e.target&&e.target.closest&&e.target.closest('#sc-dlg'))scDlgSync();});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.classList||!el.classList.contains('sc-in'))return;
  const v=Math.floor(Number(el.value)),mx=Number(el.max)||0;if(el.value!==''&&(!Number.isFinite(v)||v<=0))el.value='';else if(v>mx)el.value=String(mx);else if(el.value!==''&&String(v)!==el.value)el.value=String(v);scDlgSync();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;
  if(document.getElementById('sc-dlg')){if(!SC.busy)scDlgClose();e.stopPropagation();}
  else if(document.getElementById('sc-crate')){if(!SC.crateBusy){scCrateClose();quietRender();}e.stopPropagation();}},true);

/* the Diplomacy page's Gifts tab: caches to open, opened and sent (the ones to open come first) */
function scSection(now){
  const n=S.nation;if(!n)return '';const wait=scWaiting(now),unpaid=scUnpaid(now),owed=new Set(unpaid.map(c=>c.id)),left=scLeft(n,now),me=myId(),paid=scPaid(n);
  const opened=[...SC.in.values()].filter(c=>(c.o||paid.includes(c.id))&&!owed.has(c.id)).sort((a,b)=>(b.o||b.t)-(a.o||a.t)).slice(0,8);
  const sent=[...SC.out.values()].sort((a,b)=>b.t-a.t).slice(0,10),pend=scSent(n).filter(e=>!e.k&&!SC.out.has(me+'_'+e.id));
  const who=(id,nm)=>{const x=findNation(id);return x?nationLink(x.id,x.n.name,x.me):esc(nm);};
  const flag=id=>{const x=findNation(id);return `<span class="sc-fl">${x?flagSVG(x.n.flag,''):''}</span>`;};
  const row=(id,nm,r,extra)=>`<li class="sc-li">${flag(id)}<span class="sc-b"><b>${who(id,nm)}</b><span class="sc-its">${scItems(r)}</span>${extra}</span></li>`;
  return `<section class="section sc-sec" id="sc-sec" aria-labelledby="sc-h2"><h2 class="h2" id="sc-h2">Supply Caches${wait.length?` <span class="chip">${wait.length} to open</span>`:''}${unpaid.length?` <span class="chip">${unpaid.length} to collect</span>`:''}</h2>
    ${!scLinked()?`<p class="hint">Registered Nations send Supply Caches from any player’s nation page: up to ${SC_RULES.max} materials in any mix, with a message, ${SC_RULES.day} a day. Anyone can receive and open them. <button type="button" class="linkish small" data-act="acct-open">Link a sign-in</button></p>`:`<p class="hint">Send a Supply Cache from any player’s nation page: up to ${SC_RULES.max} materials in any mix, with a message, ${SC_RULES.day} a day. ${now<scReadyAt(n)?`Your nation can send them a day after its founding, from ${esc(fmtTime(scReadyAt(n)))}${scDay(scReadyAt(n))!==scDay(now)?' tomorrow':''}.`:left?`You can send ${left} more today.`:`You have sent today’s ${SC_RULES.day}; more from ${esc(fmtTime(scNextDay(now)))}.`}</p>`}
    ${wait.length?`<h3 class="sub-h">Waiting to be opened</h3><ul class="sc-l">${wait.map(c=>`<li class="sc-li">${flag(c.f)}<span class="sc-b"><b>${who(c.f,c.fn)}</b><span>${fmt0(c.q)} materials${c.m?' and a message':''}</span><span class="hint">Sent ${esc(rel(c.t))} · waits until ${esc(fmtDate(c.x))}</span></span><button type="button" class="btn sm" data-act="sc-crate" data-id="${esc(c.id)}">Open</button></li>`).join('')}</ul>`:''}
    ${unpaid.length?`<h3 class="sub-h">Not received yet</h3><p class="hint">Opened, but the materials did not reach your stores: the connection dropped as the cache opened. Collect them within ${SC_RULES.pay/DAY} days of the opening.</p><ul class="sc-l">${unpaid.map(c=>`<li class="sc-li">${flag(c.f)}<span class="sc-b"><b>${who(c.f,c.fn)}</b><span class="sc-its">${scItems(c.r)}</span><span class="hint">Opened ${esc(rel(c.o))} · collect by ${esc(fmtDate(c.o+SC_RULES.pay))}</span></span><button type="button" class="btn sm" data-act="sc-crate" data-id="${esc(c.id)}">Collect</button></li>`).join('')}</ul>`:''}
    ${opened.length?`<h3 class="sub-h">Opened</h3><ul class="sc-l">${opened.map(c=>row(c.f,c.fn,c.r,`${c.m?`<q class="sc-msg">${esc(c.m)}</q>`:''}<span class="hint">Sent ${esc(rel(c.t))}</span>`)).join('')}</ul>`:''}
    ${pend.length||sent.length?`<h3 class="sub-h">Sent</h3><ul class="sc-l">${pend.map(e=>row(e.to,nameOf(e.to),e.r,'<span class="hint">On its way: it is sent as soon as your nation is saved.</span>')).join('')}${sent.map(c=>row(c.to,c.tn,c.r,`<span class="hint">Sent ${esc(rel(c.t))} · ${c.o?'opened '+esc(rel(c.o)):'not opened yet'}</span>`)).join('')}</ul>`:''}
    ${!wait.length&&!unpaid.length&&!opened.length&&!pend.length&&!sent.length?'<p class="hint">Caches sent to you, and those you send, appear here.</p>':''}</section>`;
}
dpGifts=(f=>function(now){const h=f.apply(this,arguments);now=now||Date.now();let s='';try{s=scSection(now);}catch(e){}return scWaiting(now).length||scUnpaid(now).length?s+h:h+s;})(dpGifts);
/* on the menu, and in the bell (both open the Gifts tab) */
nvxCompute=(f=>function(n,now){const out=f.apply(this,arguments);try{
  const add=(k,w)=>{if(k<1)return;const x=out.diplomacy||(out.diplomacy={k:0,w:[],at:[],e:0,d:0});x.k+=k;x.w.push(w);x.at.push({sel:dpAt('gifts'),k,w});};
  const k=scWaiting(now).length,u=scUnpaid(now,true).length;
  add(k,k===1?'a Supply Cache to open':k+' Supply Caches to open');add(u,u===1?'a Supply Cache to collect':u+' Supply Caches to collect');}catch(e){}return out;})(nvxCompute);
NOTIF_SOURCES.push((n,now)=>{if(!S.nation||n!==S.nation)return [];const out=[];
  for(const c of scWaiting(now))out.push({t:c.t,k:'supply',kl:'Supply Caches',txt:`${scFrom(c)} sent you a Supply Cache of ${fmt0(c.q)} materials${c.m?' with a message':''}. Open it on the Gifts tab.`,go:'diplomacy'});
  for(const c of scUnpaid(now,true))out.push({t:c.o,k:'supply',kl:'Supply Caches',txt:`The ${fmt0(c.q)} materials in ${scFrom(c)}’s Supply Cache did not reach your stores when it was opened. Collect them on the Gifts tab.`,go:'diplomacy'});
  for(const c of SC.out.values())if(c.o&&now-c.o<7*DAY){const x=findNation(c.to);out.push({t:c.o,k:'supply',kl:'Supply Caches',txt:`${x?x.n.name:c.tn} opened your Supply Cache of ${fmt0(c.q)} materials.`,go:'diplomacy'});}
  return out.slice(0,10);});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-v="diplomacy"],.toast-go[data-v="diplomacy"]');if(!el)return;
  const k=el.querySelector('.nt-k');if(k&&/^Supply Caches/.test(k.textContent)||el.classList.contains('toast-go')&&/^(Open|Collect) the cache/.test(el.textContent))AL.tab='gifts';},true);

/* the achievements, under Diplomacy */
achDef('dip','dip-sc1','b','Special Delivery','Send your first Supply Cache to another player.',1,x=>aT(x,'scs'));
achDef('dip','dip-sc10','s','Supply Line','Send ten Supply Caches.',10,x=>aT(x,'scs'));
achDef('dip','dip-sc50','g','Lifeline','Send fifty Supply Caches.',50,x=>aT(x,'scs'));
achDef('dip','dip-sc150','p','The Long Convoy','Send 150 Supply Caches.',150,x=>aT(x,'scs'));
achDef('dip','dip-scq1k','s','Heavy Haul','Send 1,000 materials in all by Supply Cache.',1000,x=>aT(x,'scq'));
achDef('dip','dip-scq10k','g','Arsenal of Friendship','Send 10,000 materials in all by Supply Cache.',10000,x=>aT(x,'scq'));
achDef('dip','dip-scfull','b','Packed to the Brim','Send a Supply Cache holding the full 300 materials.',1,x=>aT(x,'scfull'));
achDef('dip','dip-scmix','b','A Bit of Everything','Send a Supply Cache with all five resources in it.',1,x=>aT(x,'scmix'));
achDef('dip','dip-scday','b','Full Manifest','Send all three of a day’s Supply Caches.',1,x=>aT(x,'scday'));
achDef('dip','dip-scmsg','b','With Compliments','Send a Supply Cache with a message.',1,x=>aT(x,'scmsg'));
achDef('dip','dip-scnat','s','Open-Handed','Send Supply Caches to five different nations.',5,x=>aKeys(x,'sct:'));
achDef('dip','dip-scnat15','g','Friend to All','Send Supply Caches to fifteen different nations.',15,x=>aKeys(x,'sct:'));
achDef('dip','dip-scin1','b','Care Package','Open your first Supply Cache.',1,x=>aT(x,'sco'));
achDef('dip','dip-scin10','s','Well Supplied','Open ten Supply Caches.',10,x=>aT(x,'sco'));
achDef('dip','dip-scin50','g','Never Wanting','Open fifty Supply Caches.',50,x=>aT(x,'sco'));
achDef('dip','dip-scfrom','s','Friends in Every Port','Open Supply Caches from five different nations.',5,x=>aKeys(x,'scf:'));
achDef('dip','dip-scmut','s','Mutual Aid','Send a Supply Cache to a nation that sent you one.',1,x=>aT(x,'scmut'));
HELP_EXT.push({k:'supply',t:'Supply Caches',body:()=>`<p>Registered Nations (with a linked Google, Discord, Microsoft or email sign-in) can send Supply Caches; any nation, guests too, can receive them. On another player’s nation page, <b>Send Supply Cache</b> packs up to ${SC_RULES.max} materials from your stockpile in any mix (all ${SC_RULES.max} of one resource, or some of each), with a message of up to ${SC_RULES.msg} characters if you like. You can send ${SC_RULES.day} caches a day (the day ends at midnight UTC) to the players of your region, from a day after your nation was founded.</p>
  <p>The materials leave your stockpile at once. The cache waits ${SC_RULES.keep/DAY} days for the other nation to open it on the Diplomacy page’s Gifts tab, where they read your message. What does not fit in their stores is lost, so a nation with full stores can open it later. You both see whether it was opened. Should the connection drop as a cache opens, so that its materials do not arrive, it waits on the Gifts tab under <b>Not received yet</b>: collect it there within ${SC_RULES.pay/DAY} days.</p>
  <p>Sending and opening caches earns achievements under Diplomacy.</p>`});
/* the browser tests' window (EDICTUM_PROBE, SC) */
function scProbe(){return {linked:()=>scLinked(),SC_LINK,SC,SC_RULES,scContents,scSent,scPaid,scLeft,scToday,scWhyNot,scWaiting,scUnpaid,scUnpaidNote,scDlgShow,scSendNow,scFile,scCrateShow,scCrateOpen,scSection,scDay,scTick};}


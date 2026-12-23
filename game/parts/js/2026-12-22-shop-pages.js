/* ───────── The Shop's pages, drawn anew (22 December 2026; docs/shop.md › The page) ─────────
   The owner asked (22 December 2026) for a Shop that is easier to use, picked it from a clickable mockup, and asked for
   better art for every pack. The page has three tabs: Packs (picture cards, chosen by what they change), Club, and Mine
   (what is owned, and what is saved for later). Every pack has the same page: a large preview on the pack's own scene,
   a picture of each piece to choose, and the price with its buttons always in view. The basket is a sheet of its own.
   A new pack is a row in SHP_PACK here (its ground, its line and the three pieces on its card) and its words in SHP_SAY;
   its pieces are drawn by their kind (shpPiece). The basket's sums, the buying and what is owned stay in 0650 and 0660.
   Everything here but the state and the buttons is fetched just after the first page (docs/game-source.md): the page
   functions are marked lazy-view, and 0670's shopView and 0660's mlkDrawer call them. */

/* what a piece changes: [key, chip, the heading's words, icon] */
const SHP_AT=[['all','All','','M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'],['flag','Flag','your flag','M5 21V4M5 4.5c4-2 8 2 14 0v9c-6 2-10-2-14 0'],['arms','Arms','your arms','M5 4h14v7c0 5-3 8-7 10-4-2-7-5-7-10z'],
  ['card','Card','your card and passport','M3 6h18v12H3zM6 10h5v4H6zM14 10h4M14 14h4'],['map','Map','the map','M12 21c4-5 6-8 6-11a6 6 0 1 0-12 0c0 3 2 6 6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
  ['chat','Chat','the chat','M4 5h16v11H11l-5 4v-4H4zM8 9.5h8M8 12.5h5'],['letters','Letters','your letters','M3 6h18v12H3zM3.5 6.5 12 13l8.5-6.5'],['money','Money','your money','M3 7h18v10H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 10v4M18 10v4'],
  ['people','Portraits','your portraits','M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 3.5-7.5 8-7.5s8 2.5 8 7.5'],['edicts','Edicts','your edicts','M9.5 4h5l-1 7H17a2 2 0 0 1 2 2v3H5v-3a2 2 0 0 1 2-2h3.5zM5 20h14'],
  ['moon','Moon','the Moon','M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z'],['cards','Par Pari','Par Pari','M8 4h11v15H8zM5 7v14h11M13.5 8.5v6M10.5 11.5h6'],
  ['office','Office','your office','M4 20V9l8-5 8 5v11M4 20h16M9 20v-6h6v6'],['anthem','Anthem','your anthem','M9 17.5V5.5l10-2v12M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z']];
const SHP_OF={emblem:'flag',fpat:'flag',frame:'flag',shield:'arms',charge:'arms',card:'card',pattern:'card',badge:'card',title:'card',accent:'card',motto:'card',inscription:'card',ppshape:'card',pin:'map',territory:'map',boundary:'map',mapcol:'map',poster:'map',
  plate:'chat',paper:'letters',seal:'letters',sign:'letters',postmark:'letters',cunote:'money',custrip:'money',cumetal:'money',cushape:'money',portrait:'people',stamp:'edicts',dome:'moon',ppback:'cards',office:'office',anthem:'anthem'};
const SHP_I={bag:'M3 9.5h18l-1.7 8.8a2 2 0 0 1-2 1.7H6.7a2 2 0 0 1-2-1.7ZM7.5 9.5 10.5 4M16.5 9.5 13.5 4',heart:'M12 20C5 15 3 11.5 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5c0 3-2 6.5-9 11.5z',go:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',plus:'M12 5v14M5 12h14',tick:'M5 12.5l4.5 4.5L19 7.5'};
const shpIc=(d,c)=>`<svg class="shp-ic${c?' '+c:''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
/* the packs in the Bureau's order: the ground under the scene, the pack in a line, and its card's pieces: the large one,
   left and right; ar: its shield's tinctures */
const SHP_PACK={
  founder:{bg:'#1a2350',say:'Founder finery for your nation, a numbered certificate, your name on the Founders’ Wall and the whole Card Pack.',m:['rp-keystone','mo-arch','pb-charter']},
  valpack:{bg:'#6d1537',say:'The Sweetheart shield, a pair of lovebirds, love letters with a heart seal and a Lovers’ Bridge beside your capital.',m:['sh-heart','mo-rose','pb-hearts'],ar:['gules','argent','argent']},
  winterpack:{bg:'#14305a',say:'The Reindeer for your arms and flag, an Ice Palace beside the capital and fresh snow on your land.',m:['sh-icicle','mo-snowglobe','rp-ushanka'],ar:['azure','argent','argent']},
  bfpack:{bg:'#131217',say:'A midnight sale: a shield cut like a price tag, the Night Owl, a black-and-gold card and the receipt.',m:['sh-midnight','mo-shop','rp-nightcap'],ar:['sable','or','or']},
  medpack:{bg:'#243a78',say:'A cat with a crown for your arms, a snail with a castle on your nation card, battlements along your border and a Scriptorium to govern from.',m:['sh-tracery','mo-cathedral','pb-drummer'],ar:['azure','or','or']},
  retropack:{bg:'#5b2027',say:'A coast road at sundown on your nation card, a television tower by your capital, shag pile on your land and a Sunken Lounge to govern from.',m:['sh-plectrum','mo-jukebox','rp-shades'],ar:['purpure','or','or']},
  sagapack:{bg:'#14303f',say:'A lindenwood shield and the Raven, longships at dawn on your nation card, a stave church by your capital and a Mead Hall to govern from.',m:['sh-linden','mo-worldtree','rp-wolf'],ar:['azure','argent','argent']},
  sparpack:{bg:'#7d3c1a',say:'The Hoplon shield, a Corinthian helmet, olive terraces and the Bronze House beside your capital.',m:['sh-hoplon','mo-hoplite','rp-corinth'],ar:['gules','argent','argent']},
  beastpack:{bg:'#1f4a30',say:'Eight beasts for your arms and flag, a dragon on its hoard and Here Be Dragons on your edicts.',m:['sh-wyvern','mo-dragon','pb-serpent'],ar:['vert','or','or']},
  sailpack:{bg:'#1b3d63',say:'A rope-edged shield and the Kraken, a chart card, a lighthouse on the map and a tricorne.',m:['sh-rope','mo-bottle','rp-tricorne'],ar:['azure','argent','argent']},
  afripack:{bg:'#5e2b1c',say:'After the old kingdoms of Africa: the Great Zimbabwe shield, the mosque of Djenné by your capital and Timbuktu banknotes.',m:['sh-zimbabwe','mo-baobab','rp-gele'],ar:['or','gules','sable']},
  mayapack:{bg:'#17493f',say:'Jade, quetzal feathers and the jaguar for your government, and a stepped fret across your land.',m:['rp-quetzal','mo-pyramid','rp-jaguar']},
  idpack:{bg:'#2b3947',say:'Eleven designs for your nation card, your nation’s own fingerprint on your arms and flag, a frontier post by your capital and a Visa Hall to govern from.',m:['cd-passport','mo-registry','rp-lanyard'],ar:['gules','argent','argent']},
  orpack:{bg:'#4b1238',say:'A scutum and the aquila, a marble card, a forum on the map and a legionary helmet.',m:['sh-scutum','mo-rotunda','rp-galea'],ar:['purpure','or','or']},
  tulippack:{bg:'#5b1f2d',say:'A stepped-gable shield and the Flamed Tulip, tulip banknotes and an auction house on the map.',m:['sh-gable','mo-windmill','rp-burgher'],ar:['argent','azure','gules']},
  cartopack:{bg:'#274255',say:'Four finishes, three border lines and three colours for your land, as every neighbour sees it.',m:['tb-ribbon','mo-globe','rp-compass']},
  cbpack:{bg:'#20453a',say:'Art Deco and Acanthus banknotes, a clear window in your notes and bullion on the map.',m:['cn-deco','mo-vault','rp-acanthus']},
  embpack:{bg:'#5a1f22',say:'Your letters as an embassy sends them: a cable, treaty parchment, wax seals, signatures and postage stamps.',m:['lp-i-treaty','mo-embassy','rp-courtcoat']}
};
const shpPk=p=>SHP_PACK[p]||{bg:'#2b3947',say:'',m:(SHOP_IDS[p]||[]).slice(0,3)};

/* what each piece is, in a few words; a kind's own line where a piece has none */
const SHP_SAY={
  'bg-founder':'always beside your nation’s name: on its card, on the region board, in Messages and in the Assembly','p-firsted':'engraved security paper, printed in your flag’s own colours','f-engraver':'fine hatching, a double rule and brass rosettes round your flag',
  's-firsted':'“Enacted · First Edition”, in brass, on every edict you sign','pn-founder':'a brass medallion beside your capital on the map','in-founder':'“Founding Supporter · First Edition”, in brass lettering on your passport','te-gilt':'a brass edge, fine hatching and a quiet shimmer on your land, seen by every player in your region',
  'fp-fdawn':'the sun coming up over your flag, for founders’ flags only','fp-fcharter':'a border round your flag, for founders’ flags only','e-keystone':'an emblem for founders’ flags only','e-rosette':'an emblem for founders’ flags only',
  'rp-keystone':'an arch of dressed stones round your head of government, a keystone at the top','rp-rosette':'a pleated ribbon rosette, for any portrait in your government','np-gilt':'your name on a plate of brushed gold','mo-arch':'a triumphal arch, the first your nation put up on the Moon','pb-charter':'the founding charter, with its seal and ribbon',
  'cd-ledger':'cream register paper with blue rules and binder holes, typed like a consular register','cd-atlas':'map paper: a graticule, contour lines and a compass rose, in sepia and sea green','cd-civic':'a clean modern card: a band of your nation’s colour, a dot grid and bold type','cd-embassy':'midnight blue vellum inside a gold double rule, with gilt lettering',
  'cd-telegram':'a buff telegram form under a red printed header, the name typed on pasted tape','cd-holo':'animated: a rainbow sheen crosses the card and a foil seal turns in the corner','cd-starlit':'animated: a night sky that twinkles behind your name, with the odd shooting star','lp-i-embassy':'letter paper to match the Embassy Vellum card','lp-i-telegram':'letter paper to match the Telegram card',
  'rp-microprint':'your nation’s name in tiny letters round your head of government, as on the security lines of an identity card','rp-holo':'a rainbow foil that drifts across the portrait','np-holo':'a security foil that turns from pink to green to blue','mo-registry':'the drawers and lamps of the registry, open all night','pb-holo':'lines of microprint under a hologram',
  'cd-passport':'a page of your nation’s own passport: its dates, a hologram, and at the foot the two lines the machines read','cd-lamp':'animated: a violet lamp passes over plain paper and shows what is printed under it, a rosette, bright fibres and your name in light','cd-boarding':'a boarding pass for your nation: gate, seat and class, a line of flight and a stub to tear off','cd-steel':'brushed steel with a gold chip, and your name cut into it',
  'c-finger':'a fingerprint, on your arms and your cities’ crests','e-finger':'a fingerprint, for your flag','f-corners':'your flag held on an album page by four photo corners, with the passport office’s stamp over one of them','p-codelines':'the two machine-readable lines of your own passport, row after row','pn-frontier':'a booth with a lamp in the window, a flag on the roof and the boom raised, beside your capital',
  'te-security':'the paper of a passport over all your land on the map: fine waves, and red and blue fibres','tb-perf':'your border as a row of punched holes, to tear along','pl-datapage':'a look for your poster: an open passport, with your land where the photograph goes','s-certified':'a violet office stamp on every edict you sign','ps-visa':'the visa your visitors get in their passports: a whole sticker in colour, in your nation’s name',
  'ls-id-dry':'a paper seal pressed without ink, your nation’s name round its rim','lg-id-triplicate':'the signature of your head of government, and the two carbon copies under it','rp-lanyard':'a woven cord and a pass on a clip, for any portrait in your government','cx-thread':'a foil thread that dives in and out of your banknotes, with your own charge in every window','of-visahall':'a whole office: a terrazzo hall with a rope line up to your desk, benches, a counter, a ticket machine and a photo booth. Choose it under Redecorate',
  'sh-icicle':'a shield whose lower edge has frozen into nine icicles','c-reindeer':'a reindeer’s head as a charge on your arms, and on your cities’ crests','fp-aurora':'a flag pattern of curtains of light, in your flag’s own colours','rp-ushanka':'a fur hat with its flaps down over the ears, for any portrait in your government','rp-scarf':'a striped wool scarf wound round the neck','f-hoarfrost':'an ice frame for your flag, rime creeping in from its corners',
  'p-fairisle':'knitted stitch by stitch, with a band of snowflakes','pn-icepalace':'towers of ice beside your capital on the map','s-thaw':'a frost-blue stamp on every edict you sign','cd-frozenlake':'a winter night on your nation card','te-snow':'snow lying on your land on the map','tb-sledge':'your border on the map, drawn as a sledge’s runners','lp-i-frost':'letter paper with frost in its corners','ls-w-crystal':'pale blue wax pressed with an ice crystal',
  'lm-sleigh':'a postage stamp of the mail sledge by moonlight','ps-snowglobe':'the entry stamp your visitors get in their passports','cn-crystal':'a banknote engraving of six-armed crystals','a-glacier':'the blue of deep glacier ice, for the whole game','np-icicle':'night blue, with icicles hanging along its top','mo-snowglobe':'a village under falling snow','pb-frost':'frost ferns across a dark window',
  'sh-plectrum':'a shield cut like a guitarist’s plectrum, with a tortoiseshell rim','c-skate':'a roller skate with a wing at its heel, on your arms and your cities’ crests','fp-ribbon':'five broad stripes that run across your flag, turn the corner and climb, in your flag’s own colours','f-tvset':'your flag on a television in a wooden cabinet: two dials, a loudspeaker and an aerial on top','p-lounge':'the big round shapes of a lounge wall, one inside another',
  'pn-tvtower':'a tall mast with a round restaurant near the top and a red lamp on its tip, beside your capital','te-shag':'a deep pile carpet over all your land on the map, combed this way and that','tb-cord':'your border as the coiled cord of a telephone','hx-cola':'the brown of a cold drink in a tall glass','pl-testcard':'a look for your poster: the picture a channel shows when the programmes are over, with your map in the middle',
  'cd-coastroad':'a camper van on a coast road, palms and a big low sun, behind your nation’s name','s-astv':'a television screen and its rays, stamped on every edict you sign','a-disco':'the purple of the lights over a dance floor, for the whole game','in-standby':'“Please stand by”, in the lamps of an old studio sign, on the last page of your passport','ps-cassette':'the entry stamp your visitors get in their passports: a cassette, with your name on its label','m-splitflap':'your motto on the flaps of a departures board, letter by letter','lp-i-fanfold':'computer paper with pale green bars and a strip of holes down each side',
  'ls-rt-disc':'a gold record pressed into dark wax','lg-rt-tuned':'“Stay tuned” in a loose hand, above your nation’s name','lm-caravan':'a postage stamp of a caravan under a striped awning','rp-headphones':'big round headphones, for any portrait in your government','rp-shades':'very wide sunglasses, tinted from top to bottom, for any portrait in your government','cn-opart':'a banknote engraving of black and white shapes that seem to bulge','cm-chrome':'the sky, a horizon and the ground, sprayed on metal, for your coin','cs-daisy':'a coin with ten round petals, in any metal',
  'np-tape':'white letters pressed into a strip of glossy plastic tape','mo-jukebox':'a jukebox under glass, its tubes lit','pb-album':'a record sleeve that folds open, with its two discs','pb-mirror':'a mirror ball throwing its light round the card','pb-flower':'big round flowers, cut off by the edge like wallpaper','pb-lava':'a lava lamp, with five stripes glowing round it','of-lounge':'a whole office: a sunken ring of orange seats round a hanging fire hood, a desk like a kidney, a hi-fi and a bar. Choose it under Redecorate','an-rink':'a style for the Anthem Studio: drums four to the floor, a bass in octaves, high strings and handclaps, for skating in circles',
  'sh-tracery':'a quatrefoil from over a church door, with coloured glass set in its stone rim','c-oakcat':'a cat with a crown of oak leaves, on your arms and your cities’ crests','e-drumcat':'a cat on its hind legs with a square drum, for your flag','fp-mantling':'slashed cloth curling in from both sides of your flag, lining turned out, in your flag’s own colours','f-abbey':'your flag in the gateway of an abbey: two towers, a tiled roof and gold leaf behind','p-vinescroll':'a stem that winds from side to side, with ivy leaves in every bend',
  'pn-keep':'a keep with two blue-roofed towers and its portcullis half up, beside your capital','te-strips':'the open fields of a village over all your land on the map, each strip ploughed its own way','tb-castle':'your border as a wall with battlements, a round tower at every third corner','hx-lapis':'the blue that was ground from stone and cost more than gold','pl-mappa':'a look for your poster: the round world in a gold ring, the four winds blowing, and your nation in the middle of it',
  'cd-margin':'a snail with a castle on its back, a drumming cat and a trumpeting hare, marching past on gold leaf beside your nation’s name','s-marketcross':'the crier’s two bells and “Cried at the Market Cross”, stamped on every edict you sign','a-turnsole':'the violet scribes made from a wayside flower, for the whole game','in-bearer':'“Let the bearer pass”, with a scribe’s red letter, on the last page of your passport','ps-tollgate':'the entry stamp your visitors get in their passports: a gate between two towers, the date on the board across it','m-initial':'the first letter of your motto painted in blue on red and gold, with a vine under the line',
  'lp-i-indenture':'vellum cut in two through a word, so that only the other half can prove it, with ivy down the side and a cat at the foot','ls-md-rider':'honey-coloured wax on two plaited cords, pressed with a rider at the gallop','lg-md-mark':'“By my mark” and a cross, for a head of government who never learned to write','lm-snailpost':'a postage stamp of the knight who brings the letters, on his snail','rp-coif':'a hood of mail rings, for any portrait in your government','rp-oakcrown':'a gold crown with oak leaves standing up in it, for any portrait in your government',
  'cn-exchequer':'a banknote engraving of the chequered cloth a treasury counted on, with its counters','cm-champleve':'gold cut away and filled with blue enamel, a ring of coloured cells round it, for your coin','cs-siege':'a lozenge clipped from the governor’s silver plate when the money ran out, in any metal','np-scroll':'a ribbon of vellum round your name, as figures in old pictures speak','mo-cathedral':'a cathedral that has been nearly finished for two hundred years, its crane still on the roof','pb-drummer':'two blue cats with their drums, one for either end of the card',
  'of-scriptorium':'a whole office: writing desks under coloured windows, a labyrinth in the floor, chained books and a fire with a cat beside it. Choose it under Redecorate','an-macabre':'a style for the Anthem Studio: a fiddle tuned wrong on purpose, dry bones, a frame drum and one church bell, for dancing in three',
  'sh-linden':'a round shield of limewood planks, bound in rawhide, with eight iron clamps on its rim','c-raven':'the raven as the old carvers cut it, on your arms and your cities’ crests','fp-ravenbanner':'the banner the longships sailed under, at the hoist of your flag, in your flag’s own colours','f-stave':'tarred posts with a carved plait round your flag, a dragon’s head on each upper corner','p-knotwork':'broad and narrow plaits, over and under',
  'pn-stave':'three shingled roofs and their dragons, with a lamp behind the door, beside your capital','te-birch':'white birches turning gold over all your land on the map','tb-shields':'your border as a ship’s rail, with painted shields hung along it','hx-ember':'the orange of a fire at midnight','pl-runestone':'a look for your poster: a standing stone, the serpent and its runes cut round your map',
  'cd-longship':'three ships leaving a fjord at sunrise, behind your nation’s name','s-thing':'two rune stones and the word of the assembly, stamped on every edict you sign','a-lichen':'the yellow-green of lichen on old stone, for the whole game','in-saga':'a line of the Hávamál in runes, on the last page of your passport: “But renown never dies”','ps-longship':'the entry stamp your visitors get in their passports: a ship, with your name on her sail','lp-i-saga':'letter paper of goatskin, with a red plait and a painted first letter',
  'ls-sg-raven':'amber wax pressed with the raven in a ring of runes','lg-sg-witness':'your name, and the marks of the three who stood by','lm-longship':'a postage stamp of a longship at dawn','rp-wolf':'a wolf’s pelt over the shoulders, held by a ring brooch, for any portrait in your government','cn-interlace':'a banknote engraving of rows of plait, with small beasts looking out','cm-hacksilver':'hammered silver, nicked where it was tested, for your coin','cs-halfcut':'a coin cut in two to make change, in any metal',
  'np-runestone':'grey stone, with a red serpent’s ribbon round your name','mo-worldtree':'an ash tree under glass, with a raven at the top and a serpent round its trunk','pb-ravens':'two ravens, one for either end of the card','of-meadhall':'a whole office: log walls, a long hearth, furs on the benches and a high seat. Choose it under Redecorate','an-skald':'a style for the Anthem Studio: a plucked lyre, a skin drum, slow and deep, and low voices without words',
  'sh-hoplon':'the round shield of the phalanx, its bronze rim catching the light','c-lambda':'the letter the Lakedaimonians painted on their shields, on your arms and your cities’ crests','c-corinth':'the bowl, the nose-guard and the crest, on your arms','fp-phalanx':'four ranks of shields in close order under a hedge of spears, in your flag’s own colours','f-meander':'a Greek key running right round your flag','p-greekkey':'the key, band upon band',
  'p-blackfig':'a chain of palmettes between two rules, as it runs round the shoulder of a vase','pn-chalkioikos':'the temple of Athena Chalkioikos, whose walls were sheets of bronze, beside your capital','rp-corinth':'the helmet pushed back off the face, for any portrait in your government','rp-pilos':'the plain felt cap of the later ranks','rp-cloak':'a cloak drawn over the shoulders and pinned with a fibula','s-laconic':'the whole of a Spartan answer, stamped on every edict you sign',
  'in-laconia':'“With this shield, or upon it”, on the last page of your passport','ps-hoplon':'the entry stamp your visitors get in their passports','cd-blackfig':'terracotta and slip-black, with the key and the krater along its foot','te-olive':'the hillside cut into steps, with an olive on each, over all your land on the map','tb-spears':'your border as a rank of spears standing in the ground','lp-i-skytale':'letter paper as the ribbon came off the message rod','lp-i-ostrakon':'letter paper with the grain and the colour of a potsherd',
  'ls-s-lambda':'crimson wax pressed with the letter','lm-runner':'a postage stamp of the runner who reached Sparta in two days','lg-s-laconic':'as few words as will carry the matter, over your name','cn-obol':'a banknote engraving of the obeloi Laconia used for money','cm-bronze':'a bronze that has been handled, for your coin','a-laconian':'the crimson of the cloak, for the whole game','np-meander':'terracotta red over a gold key','mo-hoplite':'a hoplite in bronze, spear in hand','pb-shieldwall':'shields locked edge to edge',
  'c-dragon':'segreant, wings raised and tail knotted','c-griffin':'an eagle before and a lion behind','c-unicorn':'rampant, with its horn and tufted tail','c-pegasus':'the winged horse, rampant','c-seahorse':'a horse before and a fish behind','c-cockatrice':'a cock’s head and legs, a dragon’s wings, a serpent’s tail','c-hydra':'one body, five heads','c-salamander':'a lizard in flames','sh-wyvern':'a shield whose chief rises in two wings',
  'p-scales':'overlapping scales','p-feathers':'griffin feathers laid herringbone','fp-serpent':'a serpent winding across the field to its head at the fly','f-ouroboros':'a serpent all the way round your flag, taking its own tail','s-dragons':'a stamp on every edict you sign, as old maps marked the unknown','pn-hoard':'a green dragon curled on a heap of gold beside your capital','te-scales':'scales over your land on the map, as every neighbour sees it','cd-bestiary':'vellum between bands of green scales, the name in a scribe’s red',
  'lp-i-bestiary':'letter paper with a green and gold rule and faint scales','ls-e-griffin':'the Griffin in gold on green wax','np-scales':'green dragonhide with a gold edge','mo-dragon':'a dragon asleep round its tree','pb-serpent':'the serpent that takes its own tail',
  'sh-rope':'a ship’s-boat shield with rope bights along the top','c-kraken':'the deep’s great beast, on your arms','cd-chart':'old chart paper, a compass rose, rhumb lines and a rope border','s-charted':'a compass rose, stamped on every edict you sign','p-swell':'rolling swells','pn-light':'a striped lighthouse with its beam, beside your capital on the map','lp-i-log':'ruled log-book letter paper','a-navy':'a deep sea blue, for the whole game','rp-tricorne':'the three-cornered hat, laced, with a cockade at the front',
  'rp-captain':'a white stock and waistcoat, gold-laced lapels and a fringed epaulette','np-rope':'navy, bound all round with ship’s rope','mo-bottle':'a ship under full sail, in a bottle','pb-compass':'the compass card of a ship’s binnacle',
  'p-kente':'the strip-woven cloth of the Asante','p-mudcloth':'the hand-painted bogolan of the Bamana','a-ochre':'the colour of red earth, for the whole game','a-savanna':'the colour of dry grass and gold, for the whole game','sh-zimbabwe':'the curved wall of the Great Enclosure, with its conical tower','pn-djenne':'the mosque of mud brick, beside your capital on the map','e-sankofa':'the bird that turns back for its egg','c-baobab':'the tree of life, on your arms and your cities’ crests',
  'c-goldweight':'a cast brass weight of the Akan goldsmiths','s-adinkra':'the chief of the adinkra symbols, stamped on every edict you sign','cn-manuscript':'a banknote engraving of flowing script','cn-cowrie':'a banknote engraving of the shells that were money','rp-plaque':'a frame of rosettes, as on the Benin plaques, round your head of government','rp-beadcollar':'a broad collar of beads in rings','rp-gele':'a tall headtie, folded and pleated','np-kente':'black, with a strip of kente at each end','mo-baobab':'an old baobab with a bench in its shade','pb-kente':'kente, woven strip by strip',
  'rp-quetzal':'long green tail plumes rising from a jade-studded band','rp-jaguar':'the pelt over the head and down the back, the jaguar looking out above the brow','rp-headband':'the royal band, with a jade jewel at the front','rp-crest':'hair drawn up, tied at the crown and falling forward','rp-jadetail':'long hair passed through jade tubes','rp-collar':'a broad collar of round and tubular beads, with a pectoral','rp-cape':'a spotted pelt over the shoulders','rp-mantle':'a short cape of layered feathers',
  'rp-spools':'a jade disc in each ear','rp-nosebead':'a jade bead below the nose','rp-fretring':'a frame of stepped frets round your head of government','rp-jade':'a green to engrave your head of government in','te-fret':'a stepped fret in every hex of your land, as every neighbour sees it','cd-stela':'carved limestone, jade and red ochre','cn-numerals':'a banknote engraving of numbers as the Maya wrote them','np-jade':'polished jade, stepped with gold','mo-pyramid':'a step pyramid with its temple on top','pb-longcount':'the bars and dots of the Long Count',
  'sh-midnight':'a shield cut like a price tag','c-nowl':'an owl who stayed up for the bargains, on your arms','cd-midnight':'black and gold, with a SALE band','s-sold':'a red rubber stamp on every edict you sign','p-barcode':'bars and digits','pn-tag':'a black-and-gold tag beside your capital on the map','lp-i-receipt':'till-roll letter paper','a-midgold':'the gold of a midnight sale, for the whole game','rp-nightcap':'a striped cap with a tassel, for any portrait in your government','rp-pricetag':'a tag on a string at the lapel, marked down','np-pricetag':'a black price tag, hole and all','mo-shop':'a small shop with its lights on','pb-barcode':'a bar code, and a sale sticker',
  'sh-scutum':'a legionary’s tall shield','c-aquila':'the eagle of the standards, on your arms','cd-marble':'veined marble, gilt Roman capitals and a purple stripe','s-senatus':'a temple front, stamped on every edict you sign','p-tessera':'a Roman floor, laid stone by stone','pn-forum':'a temple front beside your capital on the map','lp-i-senate':'letter paper with a purple stripe and SPQ','a-tyrian':'the emperors’ colour, for the whole game','rp-galea':'a crested helmet with cheek and neck guards, for any portrait in your government','rp-tyrian':'the emperors’ purple, to engrave your head of government in','np-marble':'your name cut into white marble','mo-rotunda':'a round temple with a gilded roof','pb-aquila':'the eagle of the standards in its wreath',
  'sh-gable':'the outline of a canal house’s stepped gable','c-tulip':'the striped tulip that started the craze, on your arms','cd-delft':'blue-and-white tiles on white glaze','cn-tulip':'a banknote engraving of rows of tulips','s-onebulb':'an auctioneer’s stamp on every edict you sign','p-tulips':'a bulb field in bloom','pn-auction':'a canal house with a tulip at its door, beside your capital on the map','lp-i-bulb':'letter paper for deals you may come to regret','a-delft':'a glazed blue, for the whole game','rp-burgher':'the tall crown and broad brim of the old Dutch portraits','rp-tulip':'a flamed tulip pinned at the lapel','np-delft':'a blue-and-white tile','mo-windmill':'a windmill among its tulips, though nothing blows up there','pb-delft':'blue flowers on white glaze',
  'te-hatch':'the engraver’s cross-hatching, in a deep shade of your colour','te-stipple':'your land stippled in ink, dot by dot','te-wash':'your colour laid on deep along the borders and paling inward, the way old maps were coloured by hand','te-grid':'a surveyor’s grid, lined up across the whole region','tb-survey':'dash, dot, dash: the map-maker’s mark for a frontier','tb-pearl':'pearls strung along your border','tb-ribbon':'a ribbon of colour just inside the line',
  'pn-windrose':'a compass rose beside your capital on the map','pl-blueprint':'a fourth look for your poster: white lines on blueprint blue','rp-compass':'a compass card round your head of government, the north point at the top','rp-pencil':'the surveyor’s pencil, for any portrait in your government','np-cartouche':'the title of an old map, on parchment','mo-globe':'a great globe on its stand','pb-terra':'the edge of the map, and what waits beyond it',
  'cn-deco':'the fans of a 1930s banking hall, engraved on your notes','cn-acanthus':'scrolling acanthus leaves, engraved on your notes','cx-window':'a see-through window in your notes, with your arms and the value in silver foil','cm-patina':'green-bronze coins, as if from the vaults of a much older bank','cs-sqhole':'a round coin with a square hole','cd-treasury':'your nation card, printed like a banknote','s-backed':'the bank’s columns, stamped on every edict you sign','pn-bullion':'three gold bars beside your capital on the map','lp-i-cheque':'letter paper on green safety paper','rp-acanthus':'the scrolling leaves of a banknote’s border, round your head of government','rp-waistcoat':'a banker’s waistcoat with a watch chain across it, for any portrait in your government','np-banknote':'the fine green waves of a banknote','mo-vault':'the great round door of the vault, a little open','pb-rosette':'an engraver’s rosette, as on a banknote',
  'lp-i-cable':'a teleprinter form marked confidential, with a red band along the top','lp-i-treaty':'heavy parchment with a red ribbon down its margin','lp-i-consular':'a green visa page with a guilloche ground','ls-e-ribbon':'red wax over two blue ribbons','ls-e-star':'midnight wax ringed with gold','ls-e-chop':'a square red seal, pressed rather than poured','lg-e-regards':'your signature under the diplomat’s closing line','lg-e-monogram':'your nation’s initials in a ring beside your signature','lm-flag':'a perforated stamp with your flag, cancelled with your capital’s name and the day','lm-avion':'the airmail label, with the same postmark',
  'rp-courtcoat':'a standing collar and coat front, embroidered with oak leaves, for any portrait in your government','rp-lapelpin':'your own flag, pinned at the lapel','np-airmail':'the red and blue edge of an airmail letter','mo-embassy':'the first embassy off the Earth, flag and all','pb-letter':'an envelope, sealed and tied',
  'sh-heart':'a shield in the shape of a heart','c-lovebirds':'two doves beak to beak, a heart over them, on your arms and your cities’ crests','f-lace':'scalloped and pierced like a doily, round your flag','p-hearts':'small hearts in rows','s-swak':'a rose stamp on every edict you sign','pn-lovebridge':'a footbridge hung with love locks, beside your capital on the map','cd-valentine':'rose paper scattered with hearts','lp-i-love':'blush letter paper with garlands of hearts','ls-v-heart':'red wax pressed with a heart','a-rosered':'a rose red, for the whole game','np-ribbon':'your name on a satin ribbon','mo-rose':'a rose in bloom','pb-hearts':'hearts cut from paper lace'
};
const SHP_KIND={emblem:'an emblem for your flag',fpat:'a pattern for your flag',frame:'a frame for your flag',shield:'a shield for your coat of arms',charge:'a charge for your coat of arms',card:'a design for your nation card',pattern:'a banner pattern',badge:'a badge beside your name',title:'an epithet after your nation’s name',accent:'an accent colour for the whole game',inscription:'an inscription in your passport',ppshape:'an entry stamp for your visitors’ passports',
  pin:'a marker beside your capital on the map',territory:'a finish for your land on the map',boundary:'a line round your land on the map',mapcol:'a colour for your land on the map',poster:'a look for your poster',plate:'a plate behind your name in the chat',paper:'letter paper',seal:'a wax seal for your letters',sign:'a signature under your letters',postmark:'a stamp for your letters',cunote:'a banknote engraving',custrip:'a strip in your banknotes',cumetal:'a metal for your coins',cushape:'a shape for your coins',portrait:'for the portraits of your government',stamp:'a stamp on every edict you sign',dome:'under glass beside your colony on the Moon',ppback:'a back for your Par Pari cards',office:'a whole office for your government',anthem:'a style for your anthem',motto:'a frame round your motto'};
const SHP_WHERE={title:'an epithet after your nation’s name',pattern:'on your banner',plate:'behind your name in the chat',dome:'under glass beside your colony',ppback:'on the back of your Par Pari cards',emblem:'on your flag',mapcol:'for your land on the map',office:'for your government’s office',anthem:'for your national anthem',motto:'round your motto'};
function shpName(id){const u=UNLOCKS[id];if(!u)return '';return u.k==='title'?`“${u.n}”`:u.k==='emblem'?u.n+' on your flag':u.k==='mapcol'?u.n+' on the map':cap1(u.n);}
function shpSay(id){const u=UNLOCKS[id];if(!u)return '';const s=SHP_SAY[id],w=SHP_WHERE[u.k];
  if(!s&&u.k==='emblem'){const c=SHP_SAY['c'+id.slice(1)];return c?'the same as on your arms, as an emblem':SHP_KIND.emblem;}
  return s?(w&&!s.includes(w)&&['pattern','plate','dome','ppback'].includes(u.k)?s+', '+w:s):SHP_KIND[u.k]||'';}
/* the pieces of a pack by what they change, in the chips' order */
const SHP_ORD=SHP_AT.map(x=>x[0]);
function shpIds(p){return (SHOP_IDS[p]||[]).filter(id=>UNLOCKS[id]).map((id,i)=>[id,i]).sort((a,b)=>SHP_ORD.indexOf(SHP_OF[UNLOCKS[a[0]].k])-SHP_ORD.indexOf(SHP_OF[UNLOCKS[b[0]].k])||a[1]-b[1]).map(x=>x[0]);}
const shpAt=id=>UNLOCKS[id]&&SHP_OF[UNLOCKS[id].k]||'';

/* ── one piece as a picture, on the player's own nation: small for a card or a tile, big for the preview ── */
const SHP_LETTER={'lp-i-indenture':'We have received your quarrel and found it well written. Our knight set out this morning, by snail, so kindly keep the gate open until spring.','lp-i-fanfold':'Our new channel starts on Friday at eight. The first programme is a debate on parking, repeated on Saturday by request.','lp-i-saga':'Our ships will carry your grain across the grey sea, and ask only a fair harbour in return.','lp-i-cable':'CABLE. Weather cloudy with a chance of treaties. Your ambassador requests a second umbrella. More follows. STOP.','lp-i-treaty':'The High Contracting Parties, desiring to end at last the dispute over the shared lighthouse, have agreed: the light shall turn for both.','lp-i-consular':'The bearer may travel freely, carry one umbrella, and is not to be detained for longer than a cup of tea.','lp-i-receipt':'1 × NATION, LIGHTLY USED ....... €1.99. THANK YOU FOR SHOPPING AT THE BUREAU.',
  'lp-i-senate':'To the Senate: the Old Republic sends its greetings, in triplicate.','lp-i-log':'Day 41. Wind fair, sea calm. Sighted land at dawn; all hands cheered.','lp-i-bulb':'The bearer shall buy one Flamed Tulip bulb, to be lifted in spring. Witnessed at the Bulb Exchange.','lp-i-cheque':'Pay the bearer on demand the sum of one hundred. For the Central Bank.','lp-i-bestiary':'To the Keeper of Beasts. A hydra was seen at dawn on the eastern road. We await instruction, and a longer ladder.',
  'lp-i-frost':'The river froze early and the ferries wait for spring. Until the thaw, our sledges will carry your grain across the ice.','lp-i-skytale':'Send the grain by the coast road. Our runner waits for your answer, and he has been told not to wait long.','lp-i-ostrakon':'We have read your letter. If.','lp-i-love':'The bridge over the river is hung with padlocks: we would be glad to seal a lasting friendship with more than wax.'};
const SHP_WAX={embpack:['ls-e-ribbon','lg-e-regards','lm-flag'],beastpack:['ls-e-griffin','',''],winterpack:['ls-w-crystal','lg-name','lm-sleigh'],sparpack:['ls-s-lambda','lg-s-laconic','lm-runner'],medpack:['ls-md-rider','lg-md-mark','lm-snailpost'],retropack:['ls-rt-disc','lg-rt-tuned','lm-caravan'],idpack:['ls-id-dry','lg-id-triplicate',''],sagapack:['ls-sg-raven','lg-sg-witness','lm-longship'],valpack:['ls-v-heart','lg-name','lm-flag']};
function shpPiece(id,n,p,big){
  const u=UNLOCKS[id],P=shpPk(p),seed=hash(n.name||'x')%9973,k=u.k,T=P.ar||['azure','or','or'],mine=SHOP_IDS[p]||[];
  const arms=(s,c)=>czArmsSVG({s,d:'plain',t:[T[0],T[1]],c:c||'',ct:T[2],m:0,on:1}),fl=o=>flagSVG(Object.assign({},n.flag||{},o),'');
  const cu=(tb)=>Object.keys(CU_LOCK[tb]).find(x=>CU_LOCK[tb][x]===id),crd=o=>`<div class="shop-pv-hero" inert>${hero(shopPv(n,o))}</div>`;
  switch(k){
    case 'shield':return arms(Object.keys(CZ_SH_SHOP).find(s=>CZ_SH_SHOP[s]===id),mine.find(x=>UNLOCKS[x]&&UNLOCKS[x].k==='charge'));
    case 'charge':return arms('heater',id);
    case 'emblem':return fl({e:id});
    case 'fpat':return fl({p:id.slice(3)});
    case 'frame':return czFramed(id,fl({}));
    case 'card':return big?crd({cd:id}):shopCardMini(n,id);
    case 'pattern':return big?crd({p:id}):`<span class="cz-pt">${czPatSVG(id,seed,1)}</span>`;
    case 'badge':return big?crd({bg:id}):FOUNDER_PILL;
    case 'title':return `<span class="shp-tt"><b>${esc(n.name)}</b><i>${esc(u.n)}</i></span>`;
    case 'inscription':return id==='in-saga'&&!big?sgInsMini():id==='in-standby'&&!big?rtInsMini():id==='in-bearer'&&!big?mdInsMini():big&&(id==='in-founder'||id==='in-saga'||id==='in-standby'||id==='in-bearer')?`<span class="shp-pp">${ppObsSVG(shopPv(n,{ins:id}),ppDesign(n))}</span>`:id==='in-founder'?shopArt(id,n):`<span class="shop-ins-mini">${esc(u.n)}</span>`;
    case 'ppshape':return `<span class="shp-paper"><svg viewBox="0 0 122 66" aria-hidden="true">${ppStampBody({sh:id,bd:'pb-single',ink:p==='sparpack'?'pi-red':'pi-blue',ic:'',t1:n.name,t2:'ADMITTED',nm:n.name},shopNow(),'shps'+(++czSeq),false)}</svg></span>`;
    case 'stamp':return `<span class="shp-paper">${czStampArt(id,n)}</span>`;
    case 'pin':return SHOP_PIN[id]?`<svg class="shp-pin" viewBox="${{'pn-hoard':'44 4 42 46','pn-icepalace':'40 6 40 44','pn-chalkioikos':'40 6 40 44','pn-lovebridge':'36 6 48 44','pn-tvtower':'40 5 44 44','pn-frontier':'39 2 47 47'}[id]||'40 3 44 44'}" aria-hidden="true">${SHOP_PIN[id]}</svg>`:pnSVG(id,n);
    case 'territory':return ctgLandSVG(n,big?{big:1,te:id}:{mini:1,te:id});
    case 'boundary':return ctgLandSVG(n,big?{big:1,tb:id}:{mini:1,tb:id});
    case 'mapcol':return ctgLandSVG(n,{...(big?{big:1}:{mini:1}),col:Object.keys(CTG_MC).find(c=>CTG_MC[c][0]===id)});
    case 'paper':{const w=SHP_WAX[p]||['','',''];return big?`<div class="shp-letter">${shopEmbLetter(n,id,w[0],w[1],w[2],SHP_LETTER[id]||`From ${n.capital||'the capital'}: we would be glad of an answer by the next post.`)}</div>`:`<span class="lp-sw ${lpClass(id)}"><i></i><i></i><i></i></span>`;}
    case 'seal':return dmWaxN(n,id);
    case 'sign':return `<span class="shp-paper">${dmSignN(n,id)}</span>`;
    case 'postmark':return `<span class="shp-paper">${dmStampN(n,id,shopNow())}</span>`;
    case 'cunote':return cuNoteSVG(n,shopCbCur(n,{pat:cu('pat'),...(mine.includes('cx-window')?{strip:4}:{})},{}),big?{label:'A banknote in the '+u.n+' engraving'}:{mini:1,label:''});
    case 'custrip':{const st=id==='cx-thread'?5:4;return cuNoteSVG(n,shopCbCur(n,{strip:st},{}),big?{label:st===5?'A banknote with a hologram thread':'A banknote with a clear window'}:{mini:1,label:''});}
    case 'cumetal':return cuCoinSVG(n,shopCbCur(n,{},{met:cu('met'),...(mine.includes('cs-sqhole')?{shape:'sqhole'}:{})}),{label:''});
    case 'cushape':return cuCoinSVG(n,shopCbCur(n,{},{shape:cu('shape'),...(mine.includes('cm-hacksilver')?{met:'hacksilver'}:mine.includes('cm-chrome')?{met:'chrome'}:mine.includes('cm-champleve')?{met:'silver'}:{})}),{label:''});
    case 'portrait':{const L=shopPtLooks(n,p).find(x=>x.id===id);if(!L)return '';const c=L.o.ink||'var(--shp-por)';return `<span class="shp-med" style="--pc:${c};color:${c}">${cvMed(L.o)}</span>`;}
    case 'motto':if(id==='m-initial')mdArt();return `<span class="cz-mf mf-${esc(id.slice(2))}">${esc(n.motto||'Your motto')}</span>`;
    case 'office':case 'anthem':return shpPicture(id,big);
    case 'plate':return `<span class="shp-chat">${pkPlate(id,n.name)}</span>`;
  }
  return shopArt(id,n);
}
/* a sold office or anthem style as a picture of its own: src/office/<name>.webp, and <name>_s.webp for a card */
const SHP_PIC={'of-meadhall':'sg_meadhall','an-skald':'sg_skald','of-lounge':'rt_lounge','of-visahall':'id_visahall','an-rink':'rt_rink','of-scriptorium':'md_scriptorium','an-macabre':'md_macabre'};
const shpPicture=(id,big)=>SHP_PIC[id]?`<img class="sg-pic" src="${OFC_DIR}${SHP_PIC[id]}${big?'':'_s'}.webp?v=${OFC_DV}" alt="" decoding="async">`:'';
function shpArt(id,n,p,big){let h='';try{h=shpPiece(id,n,p,big);}catch(e){h='';}return `<span class="shp-a" data-k="${esc(UNLOCKS[id]?UNLOCKS[id].k:'')}">${h}</span>`;}
/* the pack's ground: its painted scene once it is here, its colour until then */
function shpScene(p){const s=pkUrl('scene',p);return s?`<img class="shp-bg" src="${s}" alt="" decoding="sync">`:'';}
const shpBg=p=>`style="--bg:${shpPk(p).bg}"`;

/* ── the three tabs ── */
function shpDay(t){try{return new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'});}catch(e){return '';}}
const shpCut=pct=>pct===50?'half price':pct+'% off';
/* how long an offer has left, for a card's tag */
function shpLeft(ms){const d=Math.floor(ms/DAY);return d<1?'Last day':d+(d===1?' day':' days')+' left';}
function shpTag(c,t){const off=shopSaleOff(c.p);if(off)return cap1(shpCut(off));if(c.until&&c.until-t<45*DAY)return shpLeft(c.until-t);return shopIsNew(c.p,t)?'New':'';}
function shpHead(n){
  const k=shopBag().length;
  return `<header class="vh shop-vh"><div class="shop-vh-t"><h1>Bureau of National Finery</h1><p>Looks only: no prestige, rank, resources or power.</p>${typeof shopFairLine==='function'?shopFairLine():''}</div>
    <button type="button" class="shp-bagb" data-act="shop-open" data-p="bag" aria-label="Open your basket${k?`, ${k} item${k===1?'':'s'}`:', empty'}">${shpIc(SHP_I.bag)}${k?`<b>${k}</b>`:''}</button></header>`;
}
/* one offer at a time: the sale, or the pack about to leave, or what a second pack saves */
function shpOffer(cards,t){
  const strip=(p,a,b,on)=>`<button type="button" class="shp-strip offer${on?' shop-sale':''}" data-act="shop-open" data-p="${p}"><span><b>${esc(a)}</b> <span>${esc(b)}</span></span>${shpIc(SHP_I.go)}</button>`;
  if(shopSaleOn()){const s=shopCat().sale,end=Date.parse(s.until)-1000,on=cards.filter(c=>c.sell&&!c.own&&shopSaleOff(c.p));
    if(on.length)return strip(on[0].p,on.length===1?`${on[0].name}, ${shpCut(s.pct)}`:`${s.name||'Sale'}: ${shpCut(s.pct)}`,'until '+shpDay(end),true);}
  const last=cards.filter(c=>c.sell&&!c.own&&c.until&&c.until-t<45*DAY).sort((a,b)=>a.until-b.until)[0];
  if(last)return strip(last.p,last.name,'on sale until '+shpDay(last.until-1000));
  return shopDealOn()?strip('bag','Two packs, '+shopBundleOff(shopBundleAvail().slice(0,2))+'% off both','more with a third'):'';
}
function shpClubStrip(t){
  const v=shopVip(),mem=shopMember(),picks=SHOP.doc&&SHOP.doc.picks||{},last=clubDrops().filter(d=>d.from<=t).pop(),now=new Date(t),m=last&&new Date(last.from);
  const mon=now.toLocaleDateString('en-GB',{month:'long',timeZone:'UTC'}),fresh=last&&m.getUTCMonth()===now.getUTCMonth()&&m.getUTCFullYear()===now.getUTCFullYear()?last.ids.length:0;
  let a='The Chancery Club',b='';
  if(mem&&clubPerOpen(v,picks,t).length){a=`Your ${mon} piece is waiting`;b='Choose one from the collection, yours for good';}
  else if(mem)b=v.renews&&!v.cancelAt&&!v.pauseAt?'Member, renews on '+shopDate(v.renews):'Member until '+shopDate(v.until);
  else b=`${shopPay('vip')} a month${fresh?`, ${shopNumW(fresh)} new piece${fresh===1?'':'s'} in ${mon}`:''}`;
  return `<button type="button" class="shp-strip club" data-act="shop-tab" data-v="club">${clubSealSVG('csl-member')}<span><b>${esc(a)}</b> <span>${esc(b)}</span></span>${shpIc(SHP_I.go)}</button>`;
}
function shpCard(c,n,t){
  const p=c.p,P=shpPk(p),g=c.gift,at=SHOP.at==='all'||g?'':shpIds(p).find(id=>shpAt(id)===SHOP.at)||'',ids=at?[at]:P.m,inn=shopBag().includes(p),tag=g?'':shpTag(c,t),via=shopBagVia(p);
  const art=g?`<span class="shp-seal">${clubSealSVG('csl-member')}</span>`:ids.map((id,i)=>`<span class="shp-m${i}">${shpArt(id,n,p)}</span>`).join('');
  const add=g||!shopBagOk(p)?'':via?`<span class="shp-with">With ${esc((shopCatP(via)||{}).name||'')}</span>`:SHOP.dr?`<span class="shp-add${inn?' on':''}" aria-hidden="true">${shpIc(inn?SHP_I.tick:SHP_I.plus)}</span>`
    :`<button type="button" class="shp-add shop-bag-b${inn?' on':''}" data-act="${inn?'shop-bag-del':'shop-bag'}" data-p="${p}" aria-label="${inn?`In your basket: take the ${esc(c.name)} out`:`Add the ${esc(c.name)} to your basket`}"${SHOP.busy?' disabled':''}>${shpIc(inn?SHP_I.tick:SHP_I.plus)}</button>`;
  return `<article class="shop-cd${g?' gift':''}" data-p="${p}" aria-labelledby="shop-cd-${p}" ${g?'style="--bg:#3b2f14"':shpBg(p)}>
    <button type="button" class="shop-cd-open" data-act="shop-open" data-p="${p}"${at?` data-id="${at}"`:''}><span class="shp-v" aria-hidden="true">${g?'':shpScene(p)}${art}${tag?`<span class="shp-tag">${esc(tag)}</span>`:''}</span>
      <span class="shp-n" id="shop-cd-${p}">${esc(c.name)}</span> <span class="shp-c">${g?'For another player’s nation':at?esc(shpName(at)):shopPieces(p)+' pieces'}</span></button>
    <div class="shp-f"><span class="shop-tag" id="shop-${p}-tag">${shopWas(p,true)}${esc(shopPay(p))}</span>${add}</div></article>`;
}
function shpPacks(n,t,cards){
  const sale=shopSortCards(cards.filter(c=>c.sell&&!c.own)),has=k=>sale.some(c=>!c.gift&&shpIds(c.p).some(id=>shpAt(id)===k)),at=SHP_AT.find(x=>x[0]===SHOP.at)||SHP_AT[0],all=at[0]==='all';
  const list=all?sale:sale.filter(c=>!c.gift&&shpIds(c.p).some(id=>shpAt(id)===at[0])),packs=sale.filter(c=>!c.gift).length;
  const chips=SHP_AT.filter(([k])=>k==='all'||k===at[0]||has(k)).map(([k,l,,d])=>`<button type="button" class="shp-chip" data-act="shop-pl" data-v="${k}" aria-pressed="${k===at[0]}">${shpIc(d)}<span>${l}</span></button>`).join('');
  /* the Forbidden Reach (SHOP.doc.fr) never asks: everything is the tester's there */
  const wait=!SHOP.cfg&&S.mode==='world'&&!(SHOP.doc&&SHOP.doc.fr)?'<p class="hint" role="status">Asking the Bureau for the rest of its shelves…</p>':'';
  const none=!packs?wait?'':`<p class="hint shop-empty">${cards.some(c=>c.own)?'Every pack the Bureau sells is yours already. <button type="button" class="linkish" data-act="shop-tab" data-v="mine">See what you have</button>':'Nothing is on sale at the moment.'}</p>`:!list.length?'<p class="hint shop-empty">No pack on sale changes this at the moment.</p>':'';
  return `${fgfBanner()}<div class="shp-strips">${shpOffer(cards,t)}${shpClubStrip(t)}</div>
    ${packs?`<div class="shp-chips" role="group" aria-label="Shop by what it changes" data-sk="at">${chips}</div>
    <div class="shp-h"><h2>${all?'All packs':`${list.length} pack${list.length===1?'':'s'} for ${at[2]}`}</h2><label class="shop-sort"><span>Sort</span> <select id="shop-sort" class="input">${SHOP_SORTS.map(([k,l])=>`<option value="${k}"${SHOP.sort===k?' selected':''}>${esc(l)}</option>`).join('')}</select></label></div>`:''}
    <div class="shop-grid">${list.map((c,i)=>shpCard(c,n,t)+(all&&i===Math.min(3,list.length-1)?`<div class="shp-mid">${shpClubStrip(t)}</div>`:'')).join('')}</div>${none}${wait}`;
}
/* what the player has, and what they saved for later */
function shpMine(n,t,cards){
  const own=cards.filter(c=>c.own),kept=cards.filter(c=>!c.own&&c.sell&&SHOP.wish.has(c.p)),pic=(p,k)=>`<span class="shp-th" aria-hidden="true" ${shpBg(p)}>${shpScene(p)}${shpArt(shpPk(p).m[0],n,p)}</span>`;
  const row=c=>{const p=c.p,D=SHOP.doc||{},at=D.owns&&D.owns[p],g=SHOP.gr[p],thump=g&&Date.now()-g<4000,from=shopGiftFrom(p);
    const how=!shopOwns(p)?'Comes with your Founder’s Package':D.fg===p?'Founder’s gift':from?'A gift from '+from:at?'Yours since '+shopDate(at):'Yours for good';
    return `<li class="shp-row${g?' granted':''}${thump?' thump':''}" data-p="${p}"><button type="button" class="shop-cd-open" data-act="shop-open" data-p="${p}">${pic(p)}<span class="shp-rt"><b>${esc(c.name)}</b> <span class="shop-cd-own">${shopPieces(p)} pieces · ${esc(how)}</span></span></button>
      <span class="shp-ra">${shopWearBtn(p)}<button type="button" class="btn ghost" data-act="go" data-v="customise">Customise</button></span>${g?'<span class="shop-granted" aria-hidden="true">Granted</span>':''}</li>`;};
  const save=c=>`<li class="shp-row"><button type="button" class="shop-cd-open" data-act="shop-open" data-p="${c.p}">${c.gift?`<span class="shp-th" aria-hidden="true" style="--bg:#3b2f14">${clubSealSVG('csl-member')}</span>`:pic(c.p)}<span class="shp-rt"><b>${esc(c.name)}</b> <span class="shop-tag">${shopWas(c.p,true)}${esc(shopPay(c.p))}</span></span>${shpIc(SHP_I.go)}</button></li>`;
  return `<section aria-labelledby="shp-own"><h2 class="shp-h2" id="shp-own">Your packs</h2>${own.length?`<ul class="shp-rows">${own.map(row).join('')}</ul>`:'<p class="hint">Nothing yet. What you buy here, and what you are given, is kept in this list.</p>'}</section>
    <section aria-labelledby="shp-kept"><h2 class="shp-h2" id="shp-kept">Saved for later</h2>${kept.length?`<ul class="shp-rows">${kept.map(save).join('')}</ul>`:'<p class="hint">Nothing saved. Choose the heart on a pack’s page to keep it here.</p>'}</section>
    <p><button type="button" class="linkish" data-act="shop-buys">Your purchases and invoices</button></p>`;
}
/*@lazy-view*/
function shpView(n,t){
  const cards=shopCards(n,t),tab=['club','mine'].includes(SHOP.tab)?SHOP.tab:'packs';
  const tabs=[['packs','Packs'],['club','Club'],['mine','Mine']].map(([k,l])=>`<button type="button" role="tab" id="shp-tab-${k}" data-act="shop-tab" data-v="${k}" aria-selected="${tab===k}" aria-controls="shp-page">${l}</button>`).join('');
  const body=tab==='club'?shpClub(n,t):tab==='mine'?shpMine(n,t,cards):shpPacks(n,t,cards);
  return `<div class="shp">${shpHead(n)}${SHOP.dr?'':shopNotice(n)}<div class="shp-tabs" role="tablist" aria-label="The Shop">${tabs}</div>
  <div id="shp-page" role="tabpanel" aria-labelledby="shp-tab-${tab}">${body}</div>
  <details class="shop-small-d" id="shop-small-d"${SHOP.small?' open':''}><summary>Prices, payment and refunds</summary>${shopSmall()}</details>
  ${tab==='packs'?'<p class="hint shp-wit">Your citizens will remain unimpressed.</p>':''}${shpBagBar()}</div>${shpDialog(n,t)}`;
}

/* ── a pack's page: over the Shop, or beside the map (mlkDrawer). Its id is what puts the focus back in it when the page
   is drawn again (render, 0480) ── */
/* the window slides in once (.in). The class goes once it has: left on, it was a difference at the next redraw, which then
   put a new window in place of the old one and dropped the focus of whoever had moved to a button in it */
function shpNew(){
  if(!SHOP.drNew)return false;SHOP.drNew=false;
  setTimeout(()=>{for(const e of document.querySelectorAll('.shop-dr.in,.shop-scrim.in'))e.classList.remove('in');},400);return true;
}
/*@lazy-view*/
function shpDialog(n,t){
  const p=SHOP.dr;if(!p)return '';
  if(p==='bag')return shpBasket(n,t);
  if(p!=='giftvip'&&(!SHOP_IDS[p]||p==='vip')){SHOP.dr='';return '';}
  const isNew=shpNew(),map=S.view==='map';if(SHOP_PRODUCTS.includes(p))shopSeen('drawer',p);
  const c=shopCards(n,t).find(x=>x.p===p)||{p,name:(shopCatP(p)||{}).name||'',own:shopOwns(p)||shopIncl(p),sell:false},on=SHOP.wish.has(p),cls=(isNew?' in':'')+(map?' mlk-dr':'');
  const top=`<div class="shop-dr-top"><button type="button" class="shp-back" data-act="shop-close">${shpIc(SHP_I.back)}${map?'Map':'Shop'}</button>${c.own?'':`<button type="button" class="shop-heart" data-act="shop-wish" data-p="${p}" aria-pressed="${on}" aria-label="${on?'Saved for later: take it off your list':'Save it for later'}">${shpIc(SHP_I.heart)}</button>`}<button type="button" class="shop-dr-x" data-act="shop-close" aria-label="Close">×</button></div>`;
  return `<div class="shop-scrim${cls}" data-act="shop-close"></div>
  <aside id="shp-dr" class="shop-dr shp-dr${p==='giftvip'?' small':''}${cls}" role="dialog" aria-modal="true" aria-labelledby="shp-h" tabindex="-1" ${p==='giftvip'?'':shpBg(p)}>${top}${p==='giftvip'?shpGift(n):shpPack(c,n,t)}</aside>`;
}
function shpTry(id,n){
  const u=UNLOCKS[id],placed=cellOf(n.loc)>=0,B=(a,l)=>`<button type="button" class="linkish" ${a}>${l}</button>`;if(!u)return '';
  if(!czLocked(id))return u.k==='portrait'?B('data-act="pt-edit" data-v="lead"','Open Portraits'):'';
  if(u.k==='territory'||u.k==='boundary')return placed?B(`data-act="ctg-try" data-id="${id}"`,'Try it on your map'):'';
  if(u.k==='portrait')return B('data-act="pt-edit" data-v="lead"','Try it on in Portraits');
  if(u.k==='poster')return placed?B('data-act="ctg-poster"','Try it on your poster'):'';
  const k=spotTryK(id);return k?B(`data-act="shop-spot-try" data-id="${id}" data-k="${k}"`,'Try it on'):'';
}
function shpDue(c,t){
  const p=c.p,off=shopSaleOff(p),s=off?shopCat().sale:null,out=[];if(c.own)return '';
  const line=(w,end)=>{const left=end-t,d=Math.floor(left/DAY),h=Math.floor(left%DAY/36e5);return `${w} until <time datetime="${new Date(end-1000).toISOString().slice(0,19)}Z">${esc(shpDay(end-1000))} ${new Date(end-1000).getUTCFullYear()}, 23:59 UTC</time>${left<2*DAY?`, <b>${d?d+' day'+(d===1?'':'s')+' and ':''}${h} hour${h===1?'':'s'} left</b>`:`, ${d} days left`}.`;};
  if(s)out.push(line(cap1(shpCut(off)),Date.parse(s.until)));
  if(c.until)out.push(line('On sale',c.until)+(p==='founder'?' It is not sold again after that.':''));
  return out.length?`<p class="shop-deadline">${out.join('<br>')}</p>`:'';
}
function shpPack(c,n,t){
  const p=c.p,P=shpPk(p),ids=shpIds(p),cur=ids.includes(SHOP.pc)?SHOP.pc:S.view==='map'&&ids.includes(MLK.id)?MLK.id:ids.includes(P.m[0])?P.m[0]:ids[0],u=UNLOCKS[cur],has=new Set(ids.map(shpAt)),N=ids.length,own=c.own,deal=own?'':shopDeal(p);
  const chips=SHP_AT.filter(([k])=>has.has(k)).map(([k,l,,d])=>`<button type="button" class="shp-chip" data-act="shop-pc" data-id="${ids.find(id=>shpAt(id)===k)}" aria-pressed="${shpAt(cur)===k}">${shpIc(d)}<span>${l}</span></button>`).join('');
  const tiles=ids.map(id=>`<button type="button" class="shp-tile" data-act="shop-pc" data-id="${id}" aria-pressed="${id===cur}" aria-label="${esc(shpName(id))}" title="${esc(shpName(id))}">${shpArt(id,n,p)}</button>`).join('');
  const more=p==='founder'?`<h3 class="shp-h3">And with it</h3><ul class="shop-list"><li><b>The whole Nation Identity Card Pack</b>: ${SHOP_IDS.idpack.length} more pieces, ${esc(shopPayFull('idpack'))} on its own. <button type="button" class="linkish" data-act="shop-open" data-p="idpack">See the Card Pack</button></li><li><b>Your founder’s number</b>: engraved on your certificate and passport, shown on your badge, and on the Founders’ Wall in every museum.</li><li><b>A personal certificate</b>: with your nation’s name and the date, in your museum, to print or download.</li><li><b>One Month at the Chancery</b>: thirty days of the Chancery Club. Never a subscription: nothing renews, and nothing is charged.</li></ul>${typeof fdShopHTML==='function'?fdShopHTML(t):''}`:'';
  const words=`<details class="shp-words" id="shp-words"${SHOP.words?' open':''}><summary>${p==='founder'?'These':'All'} ${N} pieces in words</summary><ul class="shop-list">${ids.map(id=>`<li><b>${esc(shpName(id))}</b>: ${esc(shpSay(id))}.</li>`).join('')}</ul></details>`;
  let state='';
  if(own){const at=SHOP.doc&&SHOP.doc.owns&&SHOP.doc.owns[p],from=shopGiftFrom(p),X=[p==='founder'?'<button type="button" class="linkish" data-act="shop-cert">See your certificate</button>':'',p==='embpack'?'<button type="button" class="linkish" data-act="go" data-v="messages">Write a letter</button>':'',p==='cartopack'?'<button type="button" class="linkish" data-act="ctg-mc-set">Map colours in Customise</button>':'',ids.some(id=>UNLOCKS[id].k==='ppback')?'<button type="button" class="linkish" data-act="shop-studio">The card back, in Par Pari</button>':''].filter(Boolean);
    state=`<p class="shop-owned"><span class="chip ok">${shopOwns(p)?'Owned':'Included'}</span> ${shopOwns(p)?(at?`since ${esc(shopDate(at))}.`:'')+(from?` A gift from ${esc(from)}.`:'')+(SHOP.doc&&SHOP.doc.fg===p?' Your founder’s thank-you gift.':'')+(SHOP.doc&&SHOP.doc.xg===p?' Your Christmas present.':''):'It comes with your Founder’s Package.'}${shopWorn(p)}${SHOP.cached?' <span class="hint">(as this device last saw it)</span>':''}</p>${X.length?`<p class="shp-x">${X.join('')}</p>`:''}`;}
  const price=`<p class="shop-price" id="shop-${p}-price">${shopWas(p,true)}<b>${esc(shopPay(p))}</b><span>once</span></p>`;
  const bar=own?`${shopWearBtn(p)}<button type="button" class="btn ghost" data-act="go" data-v="customise">Customise</button>`:c.sell?price+`<span class="shp-buy">${shopCta(p,'Buy',1)}</span>`:'<p class="hint">No longer on sale.</p>';
  return `<section class="shop-item shp-pk shop-${p}" aria-labelledby="shp-h"><div class="shp-sc" data-sk="sc:${p}">
    <div class="shp-l"><div class="shp-pv">${shpScene(p)}${shpArt(cur,n,p,1)}</div><p class="shp-cap" aria-live="polite"><span><b>${esc(shpName(cur))}</b> ${esc(cap1(shpSay(cur)))}.</span>${shpTry(cur,n)}</p></div>
    <div class="shp-bd" data-sk="bd:${p}">${shopNotice(n)}<h2 id="shp-h">${esc(c.name)}</h2><p class="shp-line">${esc(P.say)}</p><p class="shp-meta">${N+(p==='founder'?SHOP_IDS.idpack.length:0)} pieces. One payment, yours for good.${deal?` <span class="shop-deal">${esc(cap1(deal))}.</span>`:''}</p>
      ${shpDue(c,t)}${state}<div class="shp-chips" role="group" aria-label="What it changes" data-sk="pc:${p}">${chips}</div><div class="shp-tiles" role="group" aria-label="The pieces">${tiles}</div>
      ${S.view==='map'?mlkGallery(n,p):''}${more}${words}${c.sell||shopSells(p)?shopGiftHTML(p):''}</div></div>
    <div class="shp-bar">${bar}</div></section>`;
}
/* a pack's page by itself as a buyer sees it, whatever the day and whoever owns it: the browser tests' windows (EDICTUM_PROBE) */
/*@lazy-view*/
function shpPackView(p,n,t){const P=shopCatP(p);return P?shpPack({p,name:P.name,own:false,sell:true,until:Date.parse(P.until)||0},n,t):'';}
function shpGift(n){
  if(!SHOP.gift||SHOP.gift.p!=='giftvip')SHOP.gift={p:'giftvip',to:SHOP.gift&&SHOP.gift.to||''};
  return `<section class="shop-item shop-giftvip" aria-labelledby="shp-h">${shopNotice(n)}<span class="shp-seal">${clubSealSVG('csl-member')}</span><h2 id="shp-h">A month of the Club, as a gift</h2><p class="shop-price" id="shop-giftvip-price"><b>${esc(shopPay('giftvip'))}</b><span>once</span></p>
    <p>For another player’s nation: ten waiting edicts, a piece of the collection to keep and the wax seal while it lasts. It does not renew.</p>${shopGiftHTML('giftvip')}</section>`;
}

/* ── the basket ── */
function shpBagBar(){
  const ps=shopBag();if(!ps.length||SHOP.dr||SHOP.wait&&SHOP.wait.p==='bag')return '';
  const k=ps.length,sum=shopBagSum(ps),x=shopBagDealNow(ps,sum);
  return `<div class="shop-bagbar" role="region" aria-label="Your basket"><button type="button" data-act="shop-open" data-p="bag"><span aria-live="polite"><b>${k} pack${k===1?'':'s'} in your basket</b>${x?` <span>${esc(x)}</span>`:''}</span><b class="shp-sum">${esc(sum.pay)}</b>${shpIc(SHP_I.go)}</button></div>`;
}
function shpBasket(n,t){
  const ps=shopBag(),sum=shopBagSum(ps),b=shopBundle(),k=shopBundleLines(ps).length,reach=sum.b,cls=(shpNew()?' in':'')+(S.view==='map'?' mlk-dr':'');
  const row=p=>{const nm=(shopCatP(p)||{}).name||p,r=sum.rows[p];return `<li class="shop-bag-r" data-p="${p}"><span class="shp-th" aria-hidden="true" ${shpBg(p)}>${shpScene(p)}${shpArt(shpPk(p).m[0],n,p)}</span><span class="shop-bag-n"><b>${esc(nm)}</b> <span class="hint">${shopPieces(p)} pieces</span></span><span class="shop-bag-pr">${r.off?`<s class="shop-was">${esc(r.full)}</s> `:''}${esc(r.pay)}</span><button type="button" class="shp-del" data-act="shop-bag-del" data-p="${p}" aria-label="Take the ${esc(nm)} out of your basket">×</button></li>`;};
  const steps=b&&b.tiers.length?[[1,0],...b.tiers]:[],on=([m])=>k>=m&&(m===1||reach>0);
  const ladder=ps.length&&steps.length&&(k>=2||shopBundleAvail().length>=2)?`<ol class="shop-tiers" aria-label="The basket discount">${steps.map((s,i)=>{const here=on(s)&&!(steps[i+1]&&on(steps[i+1]));return `<li${on(s)?' class="on"':''}${here?' aria-current="true"':''}><b>${s[1]?s[1]+'% off':'Full price'}</b> <span>${s[0]===1?'1 pack':i===steps.length-1?s[0]+' or more':s[0]+' packs'}</span></li>`;}).join('')}</ol>`:'';
  const x=shopBagDealNow(ps,sum),out=b?ps.filter(p=>!shopBundleLines(ps).includes(p)):[];
  return `<div class="shop-scrim${cls}" data-act="shop-close"></div>
  <aside id="shp-dr" class="shop-dr shp-bagdr${cls}" role="dialog" aria-modal="true" aria-labelledby="shop-bag-h" tabindex="-1"><section class="shop-item shop-bag">
    <div class="shp-bagh"><h2 id="shop-bag-h">Your basket</h2><button type="button" class="shop-dr-x" data-act="shop-close" aria-label="Close">×</button></div>${shopNotice(n)}
    ${ps.length?`<ul class="shop-bag-l">${ps.map(row).join('')}</ul>${ladder}${x?`<p class="shp-nudge" role="note">${esc(x)}</p>`:''}${out.length&&k?`<p class="hint">${esc(cap1(shopAnd(out.map(shopThe))))} ${out.length===1?'is not counted for the basket discount and keeps its':'are not counted for the basket discount and keep their'} own price.</p>`:''}
    <div class="shp-pay"><p class="shop-price" id="shop-bag-price"><b>${esc(sum.pay)}</b> ${sum.was?`<s class="shop-was">${esc(sum.wasLoc||sum.was)}</s>`:''}${sum.save?`<span class="shp-save">You save ${esc(sum.save)}</span>`:''}</p>${shopBagCta(ps,'Pay '+sum.pay)}</div>`
    :SHOP.wait&&SHOP.wait.p==='bag'?'':`<p>Nothing in it yet. Choose the plus on any pack${shopBundleText()?': '+esc(shopBundleText()):''}.</p>`}
    <p class="hint">One checkout, one payment. Gifts and the Club are bought on their own.</p></section></aside>`;
}

/* ── the Chancery Club ── */
function shpClubState(v,t){
  const cfg=SHOP.cfg,on=!!(cfg&&cfg.on),st=v.status,fdp=v.plan==='founder',gift=v.plan==='gift'||fdp,comp=v.plan==='comp',PL=CR4_PLAN[cr4Plan()],rp=CR4_PLAN[v.plan]||CR4_PLAN.month;
  const line=comp?`Granted by the Edictum team until ${shopDate(v.until)}. It does not renew.`:fdp?`One Month at the Chancery, with your Founder’s Package, until ${shopDate(v.until)}. It does not renew, and nothing is charged.`
    :gift?`Paid until ${shopDate(v.until)}. A gift${shopGiftFrom('giftvip')?' from '+shopGiftFrom('giftvip'):''}: it does not renew, and you can join yourself once it ends.`:v.pauseAt?`Paid until ${shopDate(v.until)}. It pauses then${v.resumeAt?' until '+shopDate(v.resumeAt):''}, with nothing charged meanwhile.`
    :v.cancelAt?`Paid until ${shopDate(v.until)}. Your membership ends then: you cancelled it.`:v.renews?`Renews on ${shopDate(v.renews)} at ${shopPay(rp.p)} ${rp.per}.`:`Paid until ${shopDate(v.until)}.`;
  let seal='csl-member';try{const x=clubSealOf(S.nation);if(x)seal=x.id;}catch(e){}
  return `<div class="shp-mem">${clubSealSVG(seal)}<div><p><b>Member${v.from?' since '+esc(shpMonth(v.from)):''}</b></p><p class="hint">${esc(line)}${st==='past_due'?' <b>Your last payment did not go through.</b> Update the payment method to carry on.':''}${SHOP.cached?' (As this device last saw it.)':''}</p></div></div>
    ${fdp?`<div class="row shop-row">${shopCta(PL.p,'Stay a member · '+shopPay(PL.p)+' '+PL.per)}</div><p class="hint">Join while your days run and the days you have left are added to your first paid month, so no day is paid for twice.</p>`:''}
    <div class="row shop-row">${gift?'':`<button type="button" class="btn ghost" data-act="shop-portal"${!on||S.mode!=='world'?' disabled':''}>Manage subscription</button>`}${v.cancelAt&&on?`<button type="button" class="btn ghost" data-act="shop-resume"${SHOP.busy?' disabled':''}>Keep my membership</button>`:''}</div>${cr4PauseHTML(v,on)}${typeof fdOf==='function'&&fdOf()&&fdOf().bank?`<p class="hint">${esc(fdLine(fdOf(),t))}</p>${fdUseHTML(fdOf())}`:''}`;
}
function shpMonth(t){try{return new Date(t).toLocaleDateString('en-GB',{month:'long',year:'numeric'});}catch(e){return '';}}
function shpPlans(){
  const k0=cr4Plan(),L=[['month','Monthly','a month',''],['quarter','Every three months','every three months',''],['year','Yearly','a year','two months free']].filter(([k])=>k==='month'||shopSells(CR4_PLAN[k].p));
  return `<div class="shop-plan" role="group" aria-label="Billing">${L.map(([k,l,per,x])=>`<button type="button" class="shp-plan" data-act="shop-plan" data-v="${k}" aria-pressed="${k===k0}"><span>${l}${x?` <i class="shop-save">${x}</i>`:''}</span><span${k===k0?' id="shop-vip-price"':''}><b>${esc(shopPay(CR4_PLAN[k].p))}</b> ${per}</span></button>`).join('')}</div>`;
}
/* the collection: the month's new pieces first; a member with a choice open has a button on each */
function shpPicks(n,t,v,member){
  const on=!!(SHOP.cfg&&SHOP.cfg.on),picks=SHOP.doc&&SHOP.doc.picks||{},held=new Set(Object.values(picks)),open=v?clubPerOpen(v,picks,t):[],cur=member&&v&&Array.isArray(v.per)?v.per.find(p=>p.s<=t&&t<p.e):null,used=cur&&picks[cur.s];
  const avail=clubOpenIds(t),left=avail.filter(id=>!held.has(id)),drops=clubDrops(),last=drops.filter(d=>d.from<=t).pop(),next=drops.find(d=>d.from>t),ym=x=>{const d=new Date(x);return d.getUTCFullYear()*12+d.getUTCMonth();};
  const fresh=new Set(last&&ym(last.from)===ym(t)?last.ids:[]),can=open.length>0&&on&&S.mode==='world',mon=new Date(t).toLocaleDateString('en-GB',{month:'long',timeZone:'UTC'});
  const kindL={title:'Epithet',accent:'Accent colour',stamp:'Decision stamp',pattern:'Banner pattern',frame:'Flag frame',pin:'Capital marker'};
  const pk=id=>{const h=held.has(id),u=UNLOCKS[id];return `<li class="shop-pk${h?' held':''}"><span class="shop-pk-v" aria-hidden="true">${shpArt(id,n,'vip')}</span><span class="shop-pk-n">${esc(cap1(u.n))}<span class="hint">${esc(kindL[u.k]||'')}${fresh.has(id)?' · <b class="shop-new">New this month</b>':''}</span></span>${h?'<span class="chip ok">Yours</span>':can?`<button type="button" class="btn ghost" data-act="shop-pick" data-id="${id}"${SHOP.busy?' disabled':''}>Choose</button>`:''}</li>`;};
  const closes=p=>shopDate(p.e+clubGrace()-1),nextTxt=next?` Two new pieces join on ${shopDate(next.from)}.`:'';let note;
  if(open.length&&!left.length)note='You hold every piece in the collection so far. '+(next&&next.from<open[0].e+clubGrace()?`Two new pieces join on ${shopDate(next.from)}, and your choice waits for them.`:`Your choice stays open until ${closes(open[0])}.`);
  else if(open.length>1)note=`You have ${open.length} choices to make, one for each paid month not yet chosen for. Each stays open until five weeks after its month ends; the first closes on ${closes(open[0])}.`+nextTxt;
  else if(open.length)note=(cur&&open[0].s===cur.s?'Choose one for this month. It stays yours, membership or not.':`Choose one for your month that began on ${shopDate(open[0].s)}: the choice stays open until ${closes(open[0])}.`)+nextTxt;
  else if(member)note=(used?`This month’s choice: ${cap1(UNLOCKS[used]?UNLOCKS[used].n:used)}. The next comes with your next paid month${v.renews?' ('+shopDate(v.renews)+')':''}.`:'Your choice for this month opens once the payment is confirmed.')+nextTxt;
  else note=(v?'Your picks are yours to keep. Rejoin to choose again.':'Members choose one each paid month and keep it for good.')+nextTxt;
  const a=avail.filter(id=>fresh.has(id)),b=avail.filter(id=>!fresh.has(id)),head=can?`Choose your ${mon} piece`:a.length?`${mon}’s pieces`:'The Club’s collection';
  return `<section class="shp-picks" aria-labelledby="shp-pick-h"><h3 class="shp-h2" id="shp-pick-h">${esc(head)}</h3><p class="hint">${esc(note)}</p><ul class="shop-picks">${(can||!a.length?[...a,...b]:a).map(pk).join('')}</ul>
    ${!can&&a.length&&b.length?`<details class="shop-more"><summary>The rest of the collection, ${b.length} pieces</summary><ul class="shop-picks">${b.map(pk).join('')}</ul></details>`:''}
    <p><button type="button" class="linkish" data-act="go" data-v="customise">Try the collection on in Customise</button></p></section>`;
}
function shpClub(n,t){
  const v=shopVip(),member=shopMember(),on=!!(SHOP.cfg&&SHOP.cfg.on),paused=!member&&v&&v.status==='paused',PL=CR4_PLAN[cr4Plan()],due=v&&v.status==='past_due',g=SHOP.gr.vip,can=member&&v&&on&&S.mode==='world'&&clubPerOpen(v,SHOP.doc&&SHOP.doc.picks||{},t).length>0;
  const perk=(a,b)=>`<li><b>${a}</b><span>${b}</span></li>`,join=`${shpPlans()}<div class="shp-join">${shopCta(PL.p,(v&&!paused?'Join again for ':'Join for ')+shopPay(PL.p)+' '+PL.per)}</div>${cr4TrustHTML(PL.p)}`;
  const top=member?shpClubState(v,t):`<div class="shp-ch">${clubSealSVG('csl-member')}<h2 class="shp-h2" id="shop-v-h">Room for a busy desk, and a new piece every month</h2></div>
    <ul class="shp-perks">${perk(CAP_VIP,`edicts can wait on your desk, instead of ${CAP_BASE}`)}${perk(BQ_CLUB,`works in the construction queue, instead of ${BQ_BASE}`)}${perk(1,'piece of the collection each month, yours for good')}</ul>
    ${paused?cr4PausedHTML(v,on):v?`<p class="shop-owned"><span class="chip">Ended</span> Your membership ended on ${esc(shopDate(v.until))}. Your picks, presets, seals and Chronicle are kept.${due?' Your last payment did not go through: update the payment method to rejoin without a gap.':''}</p>${due?`<div class="row shop-row"><button type="button" class="btn" data-act="shop-portal"${!on?' disabled':''}>Update payment method</button></div>`:join}`:join}`;
  const all=`<details class="shop-more shp-all"><summary>Everything the Club includes</summary>${clubCompare()}<ul class="shop-list">
      <li><b>Ten waiting edicts instead of five.</b> The same pace of arrival for everyone: your desk just holds more while you are away.</li>
      <li><b>The Extended Construction Ledger:</b> schedule up to eight building and upgrade tasks instead of five. The same crews, build times and prices as everyone.</li>
      <li><b>One cosmetic each paid month</b> from the Club’s collection, yours to keep for good. A month’s choice stays open until five weeks after the month ends.</li>
      <li><b>A Chancery seal beside your nation’s name</b> in chat, on the board, in the Assembly and on your treaties, unless you choose to hide it: wax while you are a member, then brass at three months, silver at six, gold at twelve and the Grand seal at two years, kept for good.</li>
      <li><b>Five design presets</b> in Customise: save whole looks and switch between them. Presets only hold cosmetics you own.</li>
      <li><b>The Bureau of Statistics:</b> a dashboard of your own, charts over a year, records and streaks, a weekly report card, where you stand in the region, projections and an export of every figure.</li>
      <li><b>The Expanded National Chronicle:</b> twelve months of your decisions and a daily snapshot of your nation, private to you, to read, export or print. <button type="button" class="linkish" data-act="go" data-v="chronicle">Open it</button></li>
      <li><b>Chancery Cases:</b> a members’ story each month in four chapters, each decided by you, and an epithet to keep for a month decided in full. <button type="button" class="linkish" data-act="go" data-v="cases">Open them</button></li>
      <li><b>Your letter desk:</b> up to eight labels of your own, letters pinned in a conversation, and twelve templates for the letters you write often.</li>
      <li><b>Your layout:</b> the Overview of your nation in your own order, and a compact layout that fits more on the screen. In Settings › Display.</li>
      <li><b>Club stationery for your letters:</b> Chancery crest paper and a gold seal; your letters open with the seal breaking.</li>
      <li><b>Three Club looks for the poster of your nation</b> (World map › Poster), and a print size at 300 dots to the inch.</li></ul></details>`;
  const picks=shpPicks(n,t,v,member),seals=clubSealHTML(n,t);
  return `<section class="shop-vip shp-club${g&&Date.now()-g<4000?' thump':''}"${member?' aria-label="The Chancery Club"':' aria-labelledby="shop-v-h"'}>${can?picks+top:top+picks}${member?seals:''}${member?'':cr4PreviewHTML(n,t)}${all}${shopGiftHTML('giftvip')}${g?'<span class="shop-granted" aria-hidden="true">Granted</span>':''}</section>`;
}

/* ── the buttons of these pages (0650 has the buying and the basket) ── */
/* the page is drawn again on every choice: the focus goes back to the same button. Where to look is asked of the page as
   it is then (the open window, else the Shop itself): the button pressed may already have been replaced by the redraw, and
   no longer says whether it was in the window (22 Dec 2026: every choice after the first lost the focus) */
function shpFocus(el){
  const d=el.dataset,bag=/^shop-bag/.test(d.act||''),q=(bag?'[data-act^="shop-bag"]':`[data-act="${d.act}"]`)+(d.v?`[data-v="${CSS.escape(d.v)}"]`:'')+(d.id?`[data-id="${CSS.escape(d.id)}"]`:'')+(d.p?`[data-p="${CSS.escape(d.p)}"]`:'')+(el.classList[0]?'.'+CSS.escape(el.classList[0]):'');
  requestAnimationFrame(()=>{const b=document.querySelector((document.querySelector('.shop-dr')?'.shop-dr ':'.shp ')+q);if(b)b.focus({preventScroll:true});});
}
/* on a phone the places are one row that scrolls: bring the chosen one into it */
function shpChipsIn(){requestAnimationFrame(()=>{for(const c of document.querySelectorAll('.shp-chips')){const b=c.querySelector('[aria-pressed="true"]'),x=b&&b.offsetLeft-c.offsetLeft;
  if(b&&(x<c.scrollLeft||x+b.offsetWidth>c.scrollLeft+c.clientWidth))c.scrollLeft=x-(c.clientWidth-b.offsetWidth)/2;}});}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="shop-"]');if(!el)return;const a=el.dataset.act,v=el.dataset.v;
  if(a==='shop-tab'){SHOP.tab=['club','mine'].includes(v)?v:'packs';render();shpFocus(el);const h=document.querySelector('.shp-tabs');if(h&&h.getBoundingClientRect().top<0)h.scrollIntoView({block:'start'});}
  else if(a==='shop-pl'){SHOP.at=SHP_OF&&SHP_AT.some(x=>x[0]===v)?v:'all';render();shpFocus(el);}
  else if(a==='shop-pc'){SHOP.pc=el.dataset.id||'';render();shpFocus(el);
    /* on a short phone the picture may have scrolled away: show it */
    const b=document.querySelector('.shop-dr .shp-sc'),l=b&&b.querySelector('.shp-l');if(l&&l.getBoundingClientRect().bottom<b.getBoundingClientRect().top+90)b.scrollTo({top:0,behavior:'auto'});}
  else if(a==='shop-wish'||a==='shop-bag'||a==='shop-bag-del'&&el.classList.contains('shop-bag-b')||a==='shop-plan')shpFocus(el);
  if(a==='shop-pl'||a==='shop-pc'||a==='shop-open'||a==='shop-tab')shpChipsIn();
  if(a==='shop-buys')uxOpen('settings',null,'#set-buys');
  else if(a==='shop-studio'){PRP.studio=true;go('parpari');}
});
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='shp-words')SHOP.words=e.target.open;},true);

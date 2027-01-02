/* ───────── the Bureau of National Finery: the shop ─────────
   Cosmetics and convenience, sold through Paddle (functions/shop.js; docs/shop.md has the owner's setup). Nothing here
   is power: no prestige, no rank, no resources, no faster edicts. The server alone decides what an account owns, from
   Paddle's verified reports, and keeps it in shop/<uid>, which only its player reads. Other players' games check
   finery/<uid>, the server's list of a player's shop cosmetics, before they show one: a nation's own record (cz.u)
   cannot vouch for them. Purchases belong to the account, so they follow it to every device and to a nation founded
   later.
     The Founder's Package       seven founder cosmetics and a certificate, on sale until 1 February 2027, 23:59:59 UTC
     The Identity Card Pack      three designs for the nation card, rank borders kept
     The Chancery Club (monthly) ten waiting edicts instead of five (edictCapAt), one cosmetic a paid month from its
                                 collection (kept for good), five design presets, the Expanded National Chronicle;
                                 two new pieces join the collection at the start of each month (the catalogue's drops),
                                 a month's choice stays open five weeks after it ends, and a Chancery seal may show
                                 beside the nation's name (wax while a member; brass, silver, gold, Grand at 3, 6, 12,
                                 24 months, kept), only if the player chose it (shop step seal) and the server vouches
                                 for it (shop/<uid>.seal for the player, finery/<uid>.cl for everyone else)
   This device keeps the last shop/<uid> it saw (SHOP_KEY), to show what is owned while offline. Unowned shop
   cosmetics stay out of Customise (they are not enumerable in UNLOCKS); the Shop shows them instead. */
const SHOP_CAT=/*SHOP_CATALOGUE*/null;
const SHOP_KEY='edictum.shop.',SHOP_UNTIL=Date.UTC(2027,1,2);
const SHOP={doc:null,sig:'{}',cached:false,uid:'',cfg:null,statusP:null,statusAt:0,fin:new Map(),finSig:'[]',finUnsub:null,unsub:null,busy:'',err:'',wait:null,open:null,checking:false,pvSet:new WeakSet(),skew:0,closeT:0,local:null,localAsked:false,shut:{},gift:null,sent:null,plan:'month',tryOn:null,cl:new Map()};
const SHOP_NONE=new Set();
{
  const add=(id,k,n,src)=>Object.defineProperty(UNLOCKS,id,{value:{k,n,src},enumerable:false,configurable:true,writable:true});
  for(const [id,k,n] of [['bg-founder','badge','Founding Supporter'],['p-firsted','pattern','First Edition'],['f-engraver','frame','Engraver’s frame'],['s-firsted','stamp','Enacted · First Edition'],
    ['pn-founder','pin','Founder’s marker'],['in-founder','inscription','Founding Supporter inscription'],['te-gilt','territory','Founder’s Gilt'],
    ['fp-fdawn','fpat','Founder’s Dawn'],['fp-fcharter','fpat','Charter Bordure'],['e-keystone','emblem','Keystone'],['e-rosette','emblem','Founder’s Rosette']])add(id,k,n,'founder');
  /* the Black Friday Pack (on sale until the end of 30 November 2026, UTC): a shield and the Night Owl, on arms and flag */
  for(const [id,k,n] of [['sh-midnight','shield','Midnight Tag shield'],['c-nowl','charge','Night Owl'],['e-nowl','emblem','Night Owl'],
    ['cd-midnight','card','Midnight Sale'],['s-sold','stamp','SOLD'],['p-barcode','pattern','Barcode'],['pn-tag','pin','Price Tag'],['lp-i-receipt','paper','Receipt'],['t-bargain','title','the Bargain-Hunter'],['a-midgold','accent','Midnight Gold']])add(id,k,n,'bfpack');
  /* the Old Republic Pack: ten pieces of a senate's dignity, for arms, flag, card, decrees, banner, map, letters, name and colour */
  for(const [id,k,n] of [['sh-scutum','shield','Scutum shield'],['c-aquila','charge','Aquila'],['e-aquila','emblem','Aquila'],['cd-marble','card','Marble Senate'],['s-senatus','stamp','Senatus Consultum'],
    ['p-tessera','pattern','Tessera mosaic'],['pn-forum','pin','Forum columns'],['lp-i-senate','paper','Senate Vellum'],['t-august','title','the August'],['a-tyrian','accent','Imperial Purple']])add(id,k,n,'orpack');
  /* the Age of Sail Pack: ten pieces of a seafaring nation */
  for(const [id,k,n] of [['sh-rope','shield','Rope-edge shield'],['c-kraken','charge','Kraken'],['e-kraken','emblem','Kraken'],['cd-chart','card','Admiralty Chart'],['s-charted','stamp','Charted'],
    ['p-swell','pattern','Wave Crest'],['pn-light','pin','Lighthouse'],['lp-i-log','paper','Ship’s Log'],['t-navigator','title','the Navigator'],['a-navy','accent','Navy']])add(id,k,n,'sailpack');
  /* the Central Bank Pack: ten pieces for a nation's money, from the engraving on its notes to its bank's letter paper */
  for(const [id,k,n] of [['cn-deco','cunote','Art Deco'],['cn-acanthus','cunote','Acanthus'],['cx-window','custrip','Clear window'],['cm-patina','cumetal','Patina'],['cs-sqhole','cushape','Square-holed'],
    ['cd-treasury','card','Treasury Note'],['s-backed','stamp','Fully Backed'],['pn-bullion','pin','Bullion'],['lp-i-cheque','paper','Bank Draft'],['t-creditworthy','title','the Creditworthy']])add(id,k,n,'cbpack');
  /* the Tulip Mania Pack: eleven pieces of bulb fever, for arms, flag, card, money, decrees, banner, map, letters, name and colour */
  for(const [id,k,n] of [['sh-gable','shield','Stepped Gable shield'],['c-tulip','charge','Flamed Tulip'],['e-tulip','emblem','Flamed Tulip'],['cd-delft','card','Delftware'],['cn-tulip','cunote','Tulips'],['s-onebulb','stamp','Sold for One Bulb'],
    ['p-tulips','pattern','Tulip Rows'],['pn-auction','pin','Bulb Auction House'],['lp-i-bulb','paper','Bulb Futures Contract'],['t-speculator','title','the Speculator'],['a-delft','accent','Delft Blue']])add(id,k,n,'tulippack');
  /* the Cartographer's Pack: how the land looks on the world map (four finishes, three border lines, three map colours,
     the Wind Rose beside the capital), an epithet and the Blueprint look for the poster */
  for(const [id,k,n] of [['te-hatch','territory','Engraver’s Hatching'],['te-stipple','territory','Stippled Ink'],['te-wash','territory','Hand-Coloured'],['te-grid','territory','Survey Grid'],
    ['tb-survey','boundary','Surveyor’s Line'],['tb-pearl','boundary','String of Pearls'],['tb-ribbon','boundary','Ribboned Border'],
    ['hx-prussian','mapcol','Prussian Blue'],['hx-carmine','mapcol','Carmine'],['hx-sap','mapcol','Sap Green'],
    ['pn-windrose','pin','Wind Rose'],['t-surveyor','title','the Surveyor'],['pl-blueprint','poster','Blueprint']])add(id,k,n,'cartopack');
  /* Embassy Stationery: letters as an embassy sends them (three papers, three seals, two signatures, two postage stamps) and an epithet */
  for(const [id,k,n] of [['lp-i-cable','paper','Diplomatic Cable'],['lp-i-treaty','paper','Treaty Parchment'],['lp-i-consular','paper','Consular Folio'],
    ['ls-e-ribbon','seal','Ribboned Seal'],['ls-e-star','seal','Embassy Star'],['ls-e-chop','seal','Vermilion Chop'],['lg-e-regards','sign','Highest Consideration'],['lg-e-monogram','sign','Monogram'],
    ['lm-flag','postmark','Flag Postage'],['lm-avion','postmark','Par Avion'],['t-plenipotentiary','title','the Plenipotentiary']])add(id,k,n,'embpack');
  /* the Mayan Pack: twelve pieces for the portraits of the government (kind 'portrait': PT_SHOP says which part each is),
     a stepped-fret finish for the land on the map, the Limestone Stela card and the Dots and Bars banknote engraving */
  for(const [id,k,n] of [['rp-quetzal','portrait','Quetzal headdress'],['rp-jaguar','portrait','Jaguar headdress'],['rp-headband','portrait','Jade headband'],['rp-crest','portrait','Tied crest'],['rp-jadetail','portrait','Jade-bound hair'],
    ['rp-collar','portrait','Jade collar'],['rp-cape','portrait','Jaguar cape'],['rp-mantle','portrait','Feather mantle'],['rp-spools','portrait','Jade ear spools'],['rp-nosebead','portrait','Nose bead'],
    ['rp-fretring','portrait','Stepped fret ring'],['rp-jade','portrait','Jade ink'],['te-fret','territory','Stepped Fret'],['cd-stela','card','Limestone Stela'],['cn-numerals','cunote','Dots and Bars']])add(id,k,n,'mayapack');
  /* the African Kingdoms Pack (16 November 2026): kente and mud cloth for the banner, two colours, the Great Zimbabwe shield,
     the Great Mosque of Djenné beside the capital, the Sankofa for the flag, the baobab and an Akan gold weight for the arms,
     an adinkra stamp, two banknote engravings, and three portrait pieces (PT_SHOP says which part each is) */
  for(const [id,k,n] of [['p-kente','pattern','Kente'],['p-mudcloth','pattern','Mud Cloth'],['a-ochre','accent','Red Ochre'],['a-savanna','accent','Savanna Gold'],['sh-zimbabwe','shield','Great Zimbabwe shield'],
    ['pn-djenne','pin','Great Mosque of Djenné'],['e-sankofa','emblem','Sankofa'],['c-baobab','charge','Baobab'],['c-goldweight','charge','Gold Weight'],['s-adinkra','stamp','Adinkrahene'],
    ['cn-manuscript','cunote','Timbuktu Manuscript'],['cn-cowrie','cunote','Cowrie Shells'],['rp-plaque','portrait','Benin bronze ring'],['rp-beadcollar','portrait','Beaded collar'],['rp-gele','portrait','Gele']])add(id,k,n,'afripack');
  /* the Bestiary Pack (Flag Studio round five, 29 November 2026): five beasts of heraldry, each a charge for the arms and,
     through its twin, an emblem for the flag; drawn with the thirty new charges (FG5_ART) */
  for(const [id,k,n] of [['c-dragon','charge','Dragon'],['e-dragon','emblem','Dragon'],['c-griffin','charge','Griffin'],['e-griffin','emblem','Griffin'],['c-unicorn','charge','Unicorn'],['e-unicorn','emblem','Unicorn'],
    ['c-pegasus','charge','Pegasus'],['e-pegasus','emblem','Pegasus'],['c-seahorse','charge','Sea-horse'],['e-seahorse','emblem','Sea-horse']])add(id,k,n,'beastpack');
  /* the Bestiary Pack, grown (30 November 2026): fifteen more pieces (drawn in “the Bestiary Pack, grown”, near the end) */
  for(const [id,k,n] of [['c-cockatrice','charge','Cockatrice'],['e-cockatrice','emblem','Cockatrice'],['c-hydra','charge','Hydra'],['e-hydra','emblem','Hydra'],['c-salamander','charge','Salamander'],['e-salamander','emblem','Salamander'],['sh-wyvern','shield','Wyvern shield'],['p-scales','pattern','Dragon Scales'],['p-feathers','pattern','Griffin Feathers'],['fp-serpent','fpat','Serpent'],['f-ouroboros','frame','Ouroboros'],['s-dragons','stamp','Here Be Dragons'],['pn-hoard','pin','Dragon’s Hoard'],['te-scales','territory','Dragon Scale'],['cd-bestiary','card','Bestiary Folio'],['lp-i-bestiary','paper','Illuminated Bestiary'],['ls-e-griffin','seal','Griffin Seal'],['t-dragontamer','title','the Dragon-Tamer']])add(id,k,n,'beastpack');
  /* the Winter Pack (on sale from 1 December until the end of 30 December 2026, UTC): twenty pieces of deep winter, one or
     more for every part of Customise that takes pieces (drawn in the Winter Pack's own section, after Christmas) */
  for(const [id,k,n] of [['t-evergreen','title','the Evergreen'],['e-reindeer','emblem','Reindeer'],['fp-aurora','fpat','Northern Lights'],['sh-icicle','shield','Icicle shield'],['c-reindeer','charge','Reindeer'],
    ['rp-ushanka','portrait','Ushanka'],['rp-scarf','portrait','Knitted scarf'],['f-hoarfrost','frame','Hoarfrost'],['p-fairisle','pattern','Fair Isle Knit'],['pn-icepalace','pin','Ice Palace'],
    ['s-thaw','stamp','Until the Thaw'],['cd-frozenlake','card','Frozen Lake'],['te-snow','territory','Fresh Snowfall'],['tb-sledge','boundary','Sledge Tracks'],['lp-i-frost','paper','Frosted Window'],
    ['ls-w-crystal','seal','Ice Crystal'],['lm-sleigh','postmark','Sleigh Post'],['ps-snowglobe','ppshape','Snow Globe'],['cn-crystal','cunote','Ice Crystals'],['a-glacier','accent','Glacier Blue']])add(id,k,n,'winterpack');
  /* the Spartan Pack (3 December 2026): thirty pieces of Laconia, one or more for every part of Customise that takes
     pieces (drawn in the Spartan Pack's own section, after the Winter Pack's) */
  for(const [id,k,n] of [['sh-hoplon','shield','Hoplon shield'],['c-lambda','charge','Lambda'],['c-corinth','charge','Corinthian Helmet'],['e-lambda','emblem','Lambda'],['e-corinth','emblem','Corinthian Helmet'],
    ['fp-phalanx','fpat','Phalanx'],['f-meander','frame','Meander'],['p-greekkey','pattern','Greek Key'],['p-blackfig','pattern','Black-Figure Band'],['pn-chalkioikos','pin','the Bronze House'],
    ['rp-corinth','portrait','Corinthian helmet'],['rp-pilos','portrait','Pilos cap'],['rp-cloak','portrait','Pinned cloak'],['s-laconic','stamp','So Be It'],['in-laconia','inscription','Laconian inscription'],
    ['ps-hoplon','ppshape','Round Shield'],['cd-blackfig','card','Black-Figure Krater'],['te-olive','territory','Olive Terraces'],['tb-spears','boundary','Spear Line'],['hx-crimson','mapcol','Laconian Crimson'],
    ['hx-bronze','mapcol','Burnished Bronze'],['lp-i-skytale','paper','Skytale Strip'],['lp-i-ostrakon','paper','Ostrakon'],['ls-s-lambda','seal','Lambda Seal'],['lm-runner','postmark','Day-Runner Post'],
    ['lg-s-laconic','sign','Laconic sign-off'],['cn-obol','cunote','Iron Spits'],['cm-bronze','cumetal','Burnished bronze'],['a-laconian','accent','Laconian Crimson'],['t-laconic','title','the Laconic']])add(id,k,n,'sparpack');
  /* the Valentine's Pack (17 December 2026): twelve pieces for the February sale, drawn in its own file
     (game/parts/js/2026-12-17-valentine-pack.js) */
  for(const [id,k,n] of [['sh-heart','shield','Sweetheart shield'],['c-lovebirds','charge','Lovebirds'],['e-lovebirds','emblem','Lovebirds'],['f-lace','frame','Paper Lace'],['p-hearts','pattern','Hearts'],
    ['s-swak','stamp','Sealed with a Kiss'],['pn-lovebridge','pin','Lovers’ Bridge'],['cd-valentine','card','Valentine'],['lp-i-love','paper','Love Letter'],['ls-v-heart','seal','Heart Seal'],
    ['t-beloved','title','the Beloved'],['a-rosered','accent','Rose Red']])add(id,k,n,'valpack');
  /* the Saga Pack (23 December 2026; drawn in 2026-12-23-saga-pack.js and game/lazy/sagaart.js): thirty Norse pieces for
     every part of the nation, with the first office (chosen in Redecorate) and the first anthem style sold in the Shop */
  for(const [id,k,n] of [['sh-linden','shield','Lindenwood shield'],['c-raven','charge','Raven'],['e-raven','emblem','Raven'],['fp-ravenbanner','fpat','Raven Banner'],['f-stave','frame','Stave Carving'],['p-knotwork','pattern','Knotwork'],
    ['pn-stave','pin','Stave Church'],['te-birch','territory','Birch Forest'],['tb-shields','boundary','Shield Row'],['hx-ember','mapcol','Hearth Ember'],['pl-runestone','poster','Runestone'],['t-fartravelled','title','the Far-Travelled'],
    ['cd-longship','card','Longships at Dawn'],['s-thing','stamp','Settled at the Thing'],['a-lichen','accent','Lichen'],['in-saga','inscription','Renown never dies'],['ps-longship','ppshape','Longship'],['lp-i-saga','paper','Saga Leaf'],
    ['ls-sg-raven','seal','Raven Seal'],['lg-sg-witness','sign','Before Witnesses'],['lm-longship','postmark','Longship Post'],['rp-wolf','portrait','Wolf-fur cloak'],['cn-interlace','cunote','Interlace'],['cm-hacksilver','cumetal','Hacksilver'],
    ['cs-halfcut','cushape','Half-cut'],['np-runestone','plate','Runestone Band'],['mo-worldtree','dome','The World Tree'],['pb-ravens','ppback','Two Ravens'],['of-meadhall','office','The Mead Hall'],['an-skald','anthem','Skald’s Hall']])add(id,k,n,'sagapack');
  /* the Retro Pack (24 December 2026; drawn in 2026-12-24-retro-pack.js and game/lazy/retroart.js): thirty-five pieces of
     the seventies, with four backs for the Par Pari cards and the first motto frame sold in the Shop */
  for(const [id,k,n] of [['sh-plectrum','shield','Plectrum'],['c-skate','charge','Winged Skate'],['e-skate','emblem','Winged Skate'],['fp-ribbon','fpat','Ribbon'],['f-tvset','frame','Television Set'],['p-lounge','pattern','Lounge Wallpaper'],
    ['pn-tvtower','pin','Television Tower'],['te-shag','territory','Shag Pile'],['tb-cord','boundary','Telephone Cord'],['hx-cola','mapcol','Cola'],['pl-testcard','poster','Test Card'],['t-groovy','title','the Groovy'],
    ['cd-coastroad','card','Coast Road at Sundown'],['s-astv','stamp','As Seen on Television'],['a-disco','accent','Disco Orchid'],['in-standby','inscription','Please Stand By'],['ps-cassette','ppshape','Cassette'],['m-splitflap','motto','Split-Flap Board'],
    ['lp-i-fanfold','paper','Fan-Fold'],['ls-rt-disc','seal','Gold Disc'],['lg-rt-tuned','sign','Stay tuned'],['lm-caravan','postmark','Caravan Post'],['rp-headphones','portrait','Headphones'],['rp-shades','portrait','Wide sunglasses'],
    ['cn-opart','cunote','Op Art'],['cm-chrome','cumetal','Airbrushed Chrome'],['cs-daisy','cushape','Daisy'],['np-tape','plate','Embossed Tape'],['mo-jukebox','dome','The Jukebox'],['of-lounge','office','The Sunken Lounge'],['an-rink','anthem','Roller Rink'],
    ['pb-album','ppback','Double Album'],['pb-mirror','ppback','Mirror Ball'],['pb-flower','ppback','Flower Power'],['pb-lava','ppback','Lava Lamp']])add(id,k,n,'retropack');
  /* the Medieval Pack (25 December 2026; drawn in 2026-12-25-medieval-pack.js and game/lazy/medart.js): thirty-two pieces out of
     the margins of old books */
  for(const [id,k,n] of [['sh-tracery','shield','Tracery'],['c-oakcat','charge','Crowned Cat'],['e-drumcat','emblem','Drumming Cat'],['fp-mantling','fpat','Mantling'],['f-abbey','frame','Abbey Gate'],['p-vinescroll','pattern','Vine Scroll'],
    ['pn-keep','pin','The Keep'],['te-strips','territory','Ploughed Strips'],['tb-castle','boundary','Castle Wall'],['hx-lapis','mapcol','Lapis Lazuli'],['pl-mappa','poster','Mappa Mundi'],['t-besieged','title','the Thrice-Besieged'],
    ['cd-margin','card','Margin Parade'],['s-marketcross','stamp','Cried at the Market Cross'],['a-turnsole','accent','Turnsole'],['in-bearer','inscription','Let the Bearer Pass'],['ps-tollgate','ppshape','Toll Gate'],['m-initial','motto','Illuminated Initial'],
    ['lp-i-indenture','paper','Indenture'],['ls-md-rider','seal','Equestrian Seal'],['lg-md-mark','sign','By my mark'],['lm-snailpost','postmark','Snail Post'],['rp-coif','portrait','Mail coif'],['rp-oakcrown','portrait','Oak-leaf crown'],
    ['cn-exchequer','cunote','The Exchequer'],['cm-champleve','cumetal','Champlevé Enamel'],['cs-siege','cushape','Siege Piece'],['np-scroll','plate','Speech Scroll'],['mo-cathedral','dome','The Unfinished Cathedral'],['pb-drummer','ppback','The Drummer'],
    ['of-scriptorium','office','The Scriptorium'],['an-macabre','anthem','Danse Macabre']])add(id,k,n,'medpack');
  /* the Floating World Pack (28 December 2026; drawn in 2026-12-28-floating-world.js and game/lazy/fwart.js): thirty-two pieces
     after the woodblock prints of old Edo */
  for(const [id,k,n] of [['sh-paperfan','shield','Paper Fan'],['c-tanuki','charge','Tanuki'],['e-papercrane','emblem','Paper Crane'],['fp-greatwave','fpat','Great Wave'],['f-hangscroll','frame','Hanging Scroll'],['p-hempleaf','pattern','Hemp Leaf'],
    ['pn-pagoda','pin','Five-Storey Pagoda'],['te-mist','territory','Drifting Mist'],['tb-redbridge','boundary','Vermilion Bridge'],['hx-wisteria','mapcol','Wisteria'],['pl-thirtysix','poster','Thirty-Six Views'],['t-floatworld','title','of the Floating World'],
    ['cd-officesea','card','Office Hours at Sea'],['s-bowed','stamp','Stamped, Bowed, Done'],['a-shallows','accent','Shallows'],['in-umbrella','inscription','One Small Umbrella'],['ps-umbrella','ppshape','Paper Umbrella'],['m-curtain','motto','Shop Curtain'],
    ['lp-i-grasses','paper','Autumn Grasses'],['ls-fw-knot','seal','Plum Knot'],['lg-fw-bow','sign','With a Deep Bow'],['lm-cranepost','postmark','Crane Post'],['rp-sedgehat','portrait','Sedge hat'],['rp-foxmask','portrait','Fox mask'],
    ['cn-cranes','cunote','Thousand Cranes'],['cm-kintsugi','cumetal','Kintsugi'],['cs-koban','cushape','Koban'],['np-lantern','plate','Paper Lantern'],['mo-moonrabbits','dome','The Moon Rabbits'],['pb-twocarp','ppback','Two Carp'],
    ['of-teahouse','office','The Tea House'],['an-matsuri','anthem','Summer Festival']])add(id,k,n,'floatpack');
  /* the State Banquet Pack (29 December 2026; drawn in 2026-12-29-state-banquet.js and game/lazy/sqart.js): thirty-two pieces
     for the table and the kitchen, where the head cook is a goose */
  for(const [id,k,n] of [['sh-platter','shield','Dinner Platter'],['c-headcook','charge','Head Cook'],['e-cloche','emblem','Silver Cloche'],['fp-placeset','fpat','Place Setting'],['f-royalicing','frame','Royal Icing'],['p-tablesilver','pattern','Table Silver'],
    ['pn-statecake','pin','State Cake'],['te-waffle','territory','Waffle Plain'],['tb-piecrust','boundary','Pie Crust'],['hx-pistachio','mapcol','Pistachio'],['pl-dish','poster','Dish of the Day'],['t-secondhelping','title','of the Second Helping'],
    ['cd-longtable','card','The Long Table'],['s-gravy','stamp','Approved, with Gravy'],['a-hotchoc','accent','Hot Chocolate'],['in-sayno','inscription','Would Not Say No'],['ps-friedegg','ppshape','Fried Egg'],['m-specials','motto','Specials Board'],
    ['lp-i-fare','paper','Bill of Fare'],['ls-sq-tart','seal','Jam Tart'],['lg-sq-crumbs','sign','Yours, with Crumbs'],['lm-trolley','postmark','Trolley Post'],['rp-chefhat','portrait','Chef’s hat'],['rp-napkin','portrait','Tucked napkin'],
    ['cn-pretzel','cunote','Pretzel Guilloche'],['cm-chocfoil','cumetal','Chocolate, in Foil'],['cs-bitten','cushape','Bitten'],['np-eclair','plate','Éclair'],['mo-cheesemine','dome','The Cheese Mine'],['pb-lobsterking','ppback','The Lobster King'],
    ['of-kitchen','office','The Palace Kitchen'],['an-tablemusic','anthem','Table Music']])add(id,k,n,'banqpack');
  /* the Stained Glass Pack (30 December 2026; drawn in 2026-12-30-stained-glass.js and game/lazy/vtart.js): thirty-five pieces in
     glass and lead, with a patron saint of paperwork, who is a tortoise */
  for(const [id,k,n] of [['sh-quatrelight','shield','Quatrefoil Light'],['c-saintpending','charge','Saint Pending'],['e-windowmoth','emblem','Moth at the Window'],['fp-rosewindow','fpat','Rose Window'],['f-rubycobalt','frame','Ruby and Cobalt'],['p-grisaille','pattern','Grisaille'],
    ['pn-glassspire','pin','Glass Spire'],['te-panes','territory','Leaded Panes'],['tb-jewellead','boundary','Jewelled Lead'],['hx-opaline','mapcol','Opaline'],['pl-eastwindow','poster','The East Window'],['t-semitransparent','title','the Semi-Transparent'],
    ['cd-nave','card','Morning in the Nave'],['s-clear','stamp','Perfectly Clear'],['a-amethyst','accent','Amethyst'],['in-heldup','inscription','Held Up to the Light'],['ps-windowseat','ppshape','Window Seat'],['m-donor','motto','Donor Panel'],
    ['lp-i-afternoon','paper','Afternoon Light'],['ls-vt-bullseye','seal','Bull’s-Eye'],['lg-vt-goodlight','sign','In a Good Light'],['lm-riverdawn','postmark','River at Dawn'],['rp-rosespecs','portrait','Rose-tinted spectacles'],['rp-halo','portrait','Borrowed halo'],
    ['cn-rosace','cunote','Rosace'],['cx-glassthread','custrip','Glass Thread'],['cv-patron','cupor','Patron of Paperwork'],['cm-goldruby','cumetal','Gold Ruby'],['cs-lancet','cushape','Lancet'],['np-leadlight','plate','Leadlight'],
    ['mo-earthlight','dome','The Earthlight Window'],['pb-tortoisehare','ppback','Tortoise and Hare'],['pb-mothlamp','ppback','The Moth and the Lamp'],['pb-peacock','ppback','The Peacock'],['of-chapel','office','The Chapel of Records']])add(id,k,n,'glasspack');
  /* the Once Upon a Nation Pack (drawn in 2027-01-09-once-upon.js and game/lazy/ouart.js): thirty-five pieces out of the old tales,
     with a frog who is still waiting his turn to be a prince */
  for(const [id,k,n] of [['sh-storybook','shield','Open Storybook'],['c-frogprince','charge','Prince in Waiting'],['e-glassslipper','emblem','Glass Slipper'],['fp-mattresses','fpat','Twenty Mattresses'],['f-mirrormirror','frame','Mirror, Mirror'],['p-breadcrumbs','pattern','Breadcrumb Trail'],
    ['pn-beanstalk','pin','Beanstalk'],['te-toadstool','territory','Toadstool Meadow'],['tb-briar','boundary','Briar Hedge'],['hx-fairyglass','mapcol','Fairy Glass'],['pl-popbook','poster','Pop-Up Book'],['t-everafter','title','the Happily Ever After'],
    ['cd-faraway','card','Far, Far Away'],['s-happily','stamp','They Governed Happily'],['a-witchbrew','accent','Witch’s Brew'],['in-midnight','inscription','Home by Midnight'],['ps-pumpkin','ppshape','Pumpkin Coach'],['m-braid','motto','Golden Braid'],
    ['lp-i-chapter','paper','Chapter One'],['ls-ou-apple','seal','Poisoned Apple'],['lg-ou-theend','sign','The End, for Now'],['lm-wolfpost','postmark','Wolf Post'],['rp-bonnet','portrait','Grandmother’s bonnet'],['rp-redhood','portrait','Red hood'],['rp-growingnose','portrait','Growing nose'],
    ['cn-spinwheel','cunote','Spinning Wheel'],['cm-strawgold','cumetal','Straw into Gold'],['cs-magicbean','cushape','Magic Bean'],['np-covers','plate','Under the Covers'],['mo-cowcame','dome','Where the Cow Came Over'],
    ['pb-redwolf','ppback','Red and the Wolf'],['pb-twelve','ppback','Twelve O’Clock'],['pb-threebears','ppback','The Three Bears'],['of-gingerbread','office','The Gingerbread Cabinet'],['an-galop','anthem','Midnight Galop']])add(id,k,n,'talepack');
  /* the Signature Set (31 December 2026; drawn in 2026-12-31-signature-set.js and game/lazy/sigart.js): fourteen pieces of its
     own, beside the Card Pack and the packs its buyer chooses */
  for(const [id,k,n] of [['bg-signet','badge','Gold Signet'],['cd-signature','card','The First Signature'],['np-signature','plate','Signed in Gold'],['c-goldnib','charge','Golden Nib'],['e-goldnib','emblem','Golden Nib'],['f-signature','frame','Gold-Tooled Leather'],
    ['p-paraph','pattern','The Flourish'],['s-firsthand','stamp','Signed in Person'],['t-signatory','title','the Signatory'],['lp-i-signature','paper','Gilt-Edged'],['ls-ns-nib','seal','Midnight Wax'],['lg-ns-paraph','sign','In Your Own Hand'],
    ['rp-penpocket','portrait','Pen in the pocket'],['pb-signature','ppback','The Flourish']])add(id,k,n,'signpack');
  /* the Nation Identity Card Pack grows (25 December 2026; drawn in 2026-12-25-idcard-pack.js and game/lazy/idcardart.js):
     twenty more pieces of the passport office, the Founder's Package's too, as the rest of the pack is */
  for(const [id,k,n] of [['cd-passport','card','Passport Page'],['cd-lamp','card','Under the Lamp'],['cd-boarding','card','Boarding Pass'],['cd-steel','card','Steel Pass'],['c-finger','charge','Fingerprint'],['e-finger','emblem','Fingerprint'],
    ['f-corners','frame','Photo Corners'],['p-codelines','pattern','Code Lines'],['pn-frontier','pin','Frontier Post'],['te-security','territory','Security Paper'],['tb-perf','boundary','Perforation'],['pl-datapage','poster','Data Page'],
    ['t-documented','title','the Well-Documented'],['s-certified','stamp','Certified True Copy'],['ps-visa','ppshape','Visa Sticker'],['ls-id-dry','seal','Dry Seal'],['lg-id-triplicate','sign','In Triplicate'],
    ['rp-lanyard','portrait','Lanyard and pass'],['cx-thread','custrip','Hologram Thread'],['of-visahall','office','The Visa Hall']])add(id,k,n,'idpack');
  /* two portrait pieces in every other pack (14 November 2026): PT_SHOP says which part each is. The Identity Card Pack's
     two also come with the Founder's Package, as the rest of that pack does */
  for(const [p,list] of [['founder',[['rp-keystone','portrait','Keystone ring'],['rp-rosette','portrait','Founder’s rosette']]],['idpack',[['rp-microprint','portrait','Microprint ring'],['rp-holo','portrait','Hologram ink']]],
    ['bfpack',[['rp-nightcap','portrait','Nightcap'],['rp-pricetag','portrait','Price tag']]],['orpack',[['rp-galea','portrait','Legionary helmet'],['rp-tyrian','portrait','Tyrian purple ink']]],
    ['sailpack',[['rp-tricorne','portrait','Tricorne'],['rp-captain','portrait','Captain’s coat']]],['cbpack',[['rp-acanthus','portrait','Acanthus ring'],['rp-waistcoat','portrait','Waistcoat and watch chain']]],
    ['tulippack',[['rp-burgher','portrait','Burgher’s hat'],['rp-tulip','portrait','Tulip buttonhole']]],['cartopack',[['rp-compass','portrait','Compass ring'],['rp-pencil','portrait','Pencil behind the ear']]],
    ['embpack',[['rp-courtcoat','portrait','Embroidered court coat'],['rp-lapelpin','portrait','Flag lapel pin']]]])for(const [id,k,n] of list)add(id,k,n,p);
  /* three pieces for the newer parts of the game in every pack (22 December 2026): a plate behind the nation's name in the
     region chat (cz.np), a landmark under a glass dome beside its colony on the Moon (cz.mo), and a whole back for its Par
     Pari cards, kept in the Card Studio's design (cd.w: the id without pb-), not in cz. Drawn in
     2026-12-22-pack-pieces.js, game/lazy/packart.js and functions/parpari-core.js */
  for(const [p,list] of [['founder',[['np-gilt','plate','Gilded Charter'],['mo-arch','dome','The Founding Arch'],['pb-charter','ppback','First Charter']]],
    ['idpack',[['np-holo','plate','Hologram Strip'],['mo-registry','dome','The Registry'],['pb-holo','ppback','Microprint']]],
    ['winterpack',[['np-icicle','plate','Icicles'],['mo-snowglobe','dome','The Snow Globe'],['pb-frost','ppback','First Frost']]],
    ['sparpack',[['np-meander','plate','Temple Key'],['mo-hoplite','dome','The Hoplite'],['pb-shieldwall','ppback','Shield Wall']]],
    ['beastpack',[['np-scales','plate','Dragonhide'],['mo-dragon','dome','The Sleeping Dragon'],['pb-serpent','ppback','The World Serpent']]],
    ['sailpack',[['np-rope','plate','Ship’s Rope'],['mo-bottle','dome','The Ship in a Bottle'],['pb-compass','ppback','Compass Rose']]],
    ['afripack',[['np-kente','plate','Kente Strip'],['mo-baobab','dome','The Baobab'],['pb-kente','ppback','Kente Cloth']]],
    ['mayapack',[['np-jade','plate','Jade Band'],['mo-pyramid','dome','The Step Pyramid'],['pb-longcount','ppback','The Long Count']]],
    ['orpack',[['np-marble','plate','Marble Tablet'],['mo-rotunda','dome','The Round Temple'],['pb-aquila','ppback','The Eagle Standard']]],
    ['tulippack',[['np-delft','plate','Delft Tile'],['mo-windmill','dome','The Windmill'],['pb-delft','ppback','Blue Flowers']]],
    ['cartopack',[['np-cartouche','plate','Map Cartouche'],['mo-globe','dome','The Great Globe'],['pb-terra','ppback','Terra Incognita']]],
    ['cbpack',[['np-banknote','plate','Guilloche'],['mo-vault','dome','The Vault'],['pb-rosette','ppback','Engraver’s Rosette']]],
    ['embpack',[['np-airmail','plate','Airmail Edge'],['mo-embassy','dome','The First Embassy'],['pb-letter','ppback','Sealed Letter']]],
    ['bfpack',[['np-pricetag','plate','Price Label'],['mo-shop','dome','The Night Shop'],['pb-barcode','ppback','Bar Code']]],
    ['valpack',[['np-ribbon','plate','Satin Ribbon'],['mo-rose','dome','The Rose'],['pb-hearts','ppback','Paper Hearts']]]])for(const [id,k,n] of list)add(id,k,n,p);
  /* two more in every pack (31 December 2026), the Bestiary and Valentine's Packs among them, which had none. Which part each
     is: PT2_SHOP (2027-01-04-portraits-two.js); drawn in game/lazy/ptlook.js */
  for(const [p,a,b] of [['founder',['rp-muralcrown','Mural crown'],['rp-frockcoat','Frock coat']],
    ['idpack',['rp-customscap','Customs officer’s cap'],['rp-passport','Passport in the pocket']],
    ['bfpack',['rp-shoppingbag','Shopping bag'],['rp-sleepingbag','Sleeping bag']],
    ['orpack',['rp-lionhood','Lion-skin hood'],['rp-cuirass','Bronze cuirass']],
    ['sailpack',['rp-souwester','Sou’wester'],['rp-spyglass','Spyglass']],
    ['cbpack',['rp-eyeshade','Green eyeshade'],['rp-pinstripes','Banker’s pinstripes']],
    ['tulippack',['rp-tulipcrown','Tulip crown'],['rp-lacecollar','Lace collar']],
    ['cartopack',['rp-explorer','Explorer’s jacket'],['rp-loupe','Watchmaker’s loupe']],
    ['embpack',['rp-cockedhat','Ambassador’s cocked hat'],['rp-commander','Commander’s cross']],
    ['mayapack',['rp-maize','Maize headdress'],['rp-mirror','Obsidian mirror']],
    ['afripack',['rp-kente','Kente cloth'],['rp-goldhoops','Twisted gold earrings']],
    ['beastpack',['rp-dragonhelm','Dragon helm'],['rp-griffin','Griffin on the shoulder']],
    ['winterpack',['rp-bobblehat','Bobble hat'],['rp-earmuffs','Earmuffs']],
    ['sparpack',['rp-linencuirass','Linen cuirass'],['rp-roundshield','Round shield']],
    ['sagapack',['rp-eyeguard','Eye-guard helm'],['rp-raven','Raven on the shoulder']],
    ['retropack',['rp-sweatband','Sweatband'],['rp-butterfly','Butterfly collar']],
    ['medpack',['rp-jester','Jester’s cap'],['rp-tabard','Herald’s tabard']],
    ['floatpack',['rp-kimono','Wave kimono'],['rp-hairpins','Wisteria hairpins']],
    ['banqpack',['rp-chefwhites','Chef’s whites'],['rp-spoon','Spoon on the nose']],
    ['glasspack',['rp-glassmitre','Glass mitre'],['rp-cope','Stained-glass cope']],
    ['valpack',['rp-rosecrown','Crown of roses'],['rp-rose','Rose between the teeth']],
    ['signpack',['rp-smoking','Smoking jacket'],['rp-giltspecs','Gilt spectacles']]])for(const [id,n] of [a,b])add(id,'portrait',n,p);
  for(const [id,n] of [['cd-ledger','Diplomatic Ledger'],['cd-atlas','Atlas Edition'],['cd-civic','Civic Modern'],['cd-embassy','Embassy Vellum'],['cd-telegram','Telegram'],['cd-holo','Holographic Seal'],['cd-starlit','Starlit Charter']])add(id,'card',n,'idpack');
  /* the pack's two letter papers (drawn by LP_X with the others) */
  for(const [id,n] of [['lp-i-embassy','Embassy Letterhead'],['lp-i-telegram','Telegram Form']])add(id,'paper',n,'idpack');
  for(const [id,k,n] of [['t-illustrious','title','the Illustrious'],['t-magnanimous','title','the Magnanimous'],['a-claret','accent','Claret'],['a-verdigris','accent','Verdigris'],
    ['s-chancery','stamp','Sealed in Chancery'],['p-moire','pattern','Moiré silk'],['f-ribbon','frame','Chancery ribbon'],['pn-quill','pin','Quill'],
    /* joining the collection two at a time, at the start of each month (the catalogue's drops) */
    ['t-steadfast','title','the Steadfast'],['a-petrol','accent','Petrol'],['s-approved','stamp','Read and approved'],['p-herringbone','pattern','Herringbone'],
    ['t-farsighted','title','the Far-Sighted'],['f-marquetry','frame','Marquetry'],['a-plum','accent','Plum'],['pn-inkwell','pin','Inkwell'],
    ['s-dispatch','stamp','By dispatch'],['t-unhurried','title','the Unhurried'],['p-trellis','pattern','Trellis'],['a-sage','accent','Sage'],
    /* kept by a member who decides every chapter of a month's Chancery Case (Club idea 7, 20 December 2026; the catalogue's vip.cases) */
    ['t-cc-merciful','title','the Merciful'],['t-cc-punctual','title','the Punctual'],['t-cc-courteous','title','the Courteous'],['t-cc-observant','title','the Observant']])add(id,k,n,'vip');
}
/* the new places a cosmetic can go: a badge beside the name, the card's design, the passport's inscription, the land, the
   plate behind the name in the region chat, the landmark beside the colony on the Moon */
Object.assign(CZ_KIND,{bg:'badge',cd:'card',ins:'inscription',te:'territory',tb:'boundary',np:'plate',mo:'dome'});
Object.assign(CZ_DEF,{bg:'',cd:'',ins:'',te:'',tb:'',np:'',mo:''});
const SHOP_IDS={founder:[],idpack:[],vip:[],bfpack:[],orpack:[],sailpack:[],cbpack:[],tulippack:[],cartopack:[],embpack:[],mayapack:[],afripack:[],beastpack:[],winterpack:[],sparpack:[],valpack:[],sagapack:[],retropack:[],medpack:[],floatpack:[],banqpack:[],glasspack:[],talepack:[],signpack:[],ppclub:[]};
EMBLEMS['e-nowl']='Night Owl';if(!CZ_EMBS.includes('e-nowl'))CZ_EMBS.push('e-nowl');EMBLEMS['e-aquila']='Aquila';if(!CZ_EMBS.includes('e-aquila'))CZ_EMBS.push('e-aquila');EMBLEMS['e-kraken']='Kraken';if(!CZ_EMBS.includes('e-kraken'))CZ_EMBS.push('e-kraken');EMBLEMS['e-tulip']='Flamed Tulip';if(!CZ_EMBS.includes('e-tulip'))CZ_EMBS.push('e-tulip');EMBLEMS['e-sankofa']='Sankofa';if(!CZ_EMBS.includes('e-sankofa'))CZ_EMBS.push('e-sankofa');CZ_CHB.baobab='a baobab tree';CZ_CHB.goldweight='an Akan gold weight';
for(const id of Object.getOwnPropertyNames(UNLOCKS)){const u=UNLOCKS[id];if(u&&SHOP_IDS[u.src])SHOP_IDS[u.src].push(id);}
const shopIs=id=>!!(UNLOCKS[id]&&SHOP_IDS[UNLOCKS[id].src]);
/* ── the Club's collection as it grows: the pieces it opened with, and the catalogue's drops from their day (UTC) ── */
function clubVipCat(){const c=shopCat();return c&&c.products&&c.products.vip||null;}
function clubDrops(){const v=clubVipCat();return (v&&Array.isArray(v.drops)?v.drops:[]).map(d=>({from:Date.parse(d.from),ids:(Array.isArray(d.ids)?d.ids:[]).filter(id=>UNLOCKS[id])})).filter(d=>isFinite(d.from)).sort((a,b)=>a.from-b.from);}
function clubOpenIds(t){const v=clubVipCat();if(!v||!Array.isArray(v.collection))return SHOP_IDS.vip.slice();return [...v.collection,...clubDrops().filter(d=>d.from<=t).flatMap(d=>d.ids)].filter(id=>UNLOCKS[id]);}
function clubGrace(){const v=clubVipCat();return ((v&&v.pickGraceDays)||35)*DAY;}
/* the paid months a choice can still be made for: begun, not chosen for, and under five weeks past their end (the server's
   pickPeriod takes the earliest) */
function clubPerOpen(v,picks,t){const g=clubGrace();return (v&&Array.isArray(v.per)?v.per:[]).filter(p=>p&&p.s<=t&&t<p.e+g&&!(picks&&picks[p.s])).sort((a,b)=>a.s-b.s);}
/* ── the Chancery seals: months of membership (shop-core.js tenure/sealHeld, the same sums) ── */
const SEAL_INFO={'csl-member':{n:'Chancery seal',c:['#b5455f','#6e1f33','#f6dfe6']},'csl-brass':{n:'Brass Chancery seal',c:['#e2bf6a','#8a6416','#3d2a06']},
  'csl-silver':{n:'Silver Chancery seal',c:['#f4f6f8','#7d868f','#2c3238']},'csl-gold':{n:'Gold Chancery seal',c:['#fbeab0','#b48a2c','#4a3305']},
  'csl-grand':{n:'Grand Chancery seal',c:['#fff2c2','#c9962a','#3f2a04'],grand:1}};
function clubSeals(){const v=clubVipCat();return v&&v.seals&&typeof v.seals==='object'?v.seals:{};}
function clubTenure(v,t){if(!v||typeof v!=='object')return 0;return (+v.m||0)+(Array.isArray(v.f)?v.f.filter(x=>typeof x==='number'&&x<=t).length:0);}
function clubSealHeld(id,v,t){const sl=clubSeals();if(!v||!SEAL_INFO[id]||!Object.prototype.hasOwnProperty.call(sl,id))return false;return sl[id]?clubTenure(v,t)>=sl[id]:t<v.until;}
/* the best seal held at t: what a member shows who has chosen none of its own (functions/shop-core.js, sealBest) */
function clubSealBest(v,t){const sl=clubSeals();let best='',most=-1;for(const id of Object.keys(sl))if(sl[id]>most&&clubSealHeld(id,v,t)){best=id;most=sl[id];}return best;}
/* the player's own choice: an id, none (''), or not made (the best held) */
function clubSealAuto(d){const c=d&&d.seal;return !(c===''||typeof c==='string'&&SEAL_INFO[c]);}
function clubSealSVG(id){
  const i=SEAL_INFO[id]||SEAL_INFO['csl-member'],[hi,lo,ink]=i.c,g='csl'+(++czSeq);let edge='';
  for(let k=0;k<16;k++){const a=k*Math.PI/8;edge+=`<circle cx="${(12+9.4*Math.cos(a)).toFixed(2)}" cy="${(12+9.4*Math.sin(a)).toFixed(2)}" r="2.3"/>`;}
  const laurel=i.grand?`<path d="M6.3,16.2C5.2,13 5.6,9.6 7.8,7.2M17.7,16.2C18.8,13 18.4,9.6 16.2,7.2" fill="none" stroke="${ink}" stroke-width=".9" stroke-linecap="round" stroke-dasharray="1.2 .9"/>`:'';
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="${g}" cx=".36" cy=".3" r=".82"><stop offset="0" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></radialGradient></defs><g fill="url(#${g})">${edge}<circle cx="12" cy="12" r="9.4"/></g><circle cx="12" cy="12" r="7.2" fill="none" stroke="${ink}" stroke-opacity=".5" stroke-width=".7"/>${laurel}<path d="M9.6,17C10.2,13.2 12,9.8 15.6,6.8C15.2,10.2 13.4,13.4 10.4,16Z" fill="${ink}" fill-opacity=".88"/><path d="M9.6,17L13.4,10.4" stroke="${hi}" stroke-width=".5"/></svg>`;
}
NORM_HOOKS.push((n,d)=>{if(d&&d.iqv===1||Array.isArray(n.inbox)&&deskN(n.inbox)>CAP_BASE)n.iqv=1;});

/* ── the catalogue, the clock and prices ── */
function shopCat(){return SHOP_CAT||(SHOP.cfg&&SHOP.cfg.catalogue)||null;}
function shopUntil(){const c=shopCat(),t=c?Date.parse(c.products.founder.until):NaN;return isFinite(t)?t:SHOP_UNTIL;}
function shopNow(){return Date.now()+SHOP.skew;}
/* a sale (the catalogue's sale, which the server takes off each checkout as a Paddle discount): the share off a product
   now, 0 if none; shopCut takes it off an amount in a currency's smallest unit. Paddle rounds after tax, country by
   country (half of €2.99 is €1.49 or €1.50), so the page shows half, rounded, and the checkout the exact sum. */
function shopSaleOff(p,t){const c=shopCat(),s=c&&c.sale,P=c&&c.products[p];if(!s||!P||!(s.pct>0&&s.pct<100))return 0;const now=t==null?shopNow():t,only=[].concat(s.products||[]);return (!only.length||only.includes(p))&&now>=Date.parse(s.from)&&now<Date.parse(s.until)&&[].concat(s.kinds||[]).includes(P.kind)?s.pct:0;}
function shopSaleOn(t){const c=shopCat();return !!(c&&c.products&&Object.keys(c.products).some(p=>shopSaleOff(p,t)));}
const shopCut=(p,minor)=>{const o=shopSaleOff(p);return o?Math.round(minor*(100-o)/100):minor;};
function shopAmt(p){const c=shopCat(),a=c&&c.products[p]&&c.products[p].amount;return a?shopCut(p,a):0;}
/* one formatter a currency, kept: making one takes the browser longer than all the rest of a price tag */
function shopPrice(p,full){const c=shopCat(),a0=c&&c.products[p]&&c.products[p].amount;if(!a0)return '';const a=full?a0:shopCut(p,a0),k=c.currency||'EUR',F=shopPrice.f||(shopPrice.f={});try{return (F[k]||(F[k]=new Intl.NumberFormat('en-IE',{style:'currency',currency:k}))).format(a/100);}catch(e){return '€'+(a/100).toFixed(2);}}
/* the full price, struck through, before a price on sale */
function shopWas(p,local){const L=SHOP.local,v=local&&L&&L.p[p]?L.p[p]:shopPrice(p,true);return shopSaleOff(p)&&v?`<s class="shop-was">${esc(v)}</s> `:'';}
/* Paddle charges in the player's own currency where it can: once Paddle has said what that comes to (tax included,
   e.g. MX$209.39), the buttons show it and each euro price carries it underneath */
function shopPay(p){const L=SHOP.local;if(L&&L.p[p]&&shopSaleOff(p))return L.a&&Number.isFinite(L.a[p])&&shopMoney(L.cur,shopCut(p,L.a[p]))||shopPrice(p);return L&&L.p[p]||shopPrice(p);}
/* what a product is worth, its full price (a free gift's value, what is included): never the sale price */
function shopPayFull(p){return SHOP.local&&SHOP.local.p[p]||shopPrice(p,true);}
function shopLocalTag(p,per){const v=SHOP.local&&SHOP.local.p[p]?shopPay(p):'';return v?`<span class="shop-local">${esc(v)}${per?' '+per:''} in your currency</span>`:'';}
function shopLocalPrices(){
  const c=SHOP.cfg;if(SHOP.localAsked||!c||!c.on||!c.prices)return;SHOP.localAsked=true;
  const ids=SHOP_PRODUCTS.map(p=>c.prices[p]).filter(Boolean);
  shopApiP().then(api=>api&&typeof api.local==='function'?api.local({env:c.env,token:c.token,items:ids}):null).then(r=>{
    if(!r||!r.cur||r.cur===((shopCat()||{}).currency||'EUR'))return;
    const m={},a={};for(const p of SHOP_PRODUCTS){const v=r.prices[c.prices[p]],x=r.amounts&&r.amounts[c.prices[p]];if(v)m[p]=v;if(Number.isFinite(x))a[p]=x;}
    if(!Object.keys(m).length)return;SHOP.local={cur:r.cur,p:m,a};if(S.view==='shop'&&!document.hidden)render();}).catch(()=>{});
}
function shopLocal(t){try{return new Date(t).toLocaleString('en-GB',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});}catch(e){return new Date(t).toString();}}
function shopDate(t){try{return new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});}catch(e){return fmtDate(t);}}

/* ── what this account holds ── */
function shopOwns(p){const d=SHOP.doc;return !!(d&&d.owns&&d.owns[p]);}
function shopVip(){const d=SHOP.doc,v=d&&d.vip;return v&&typeof v.until==='number'?v:null;}
function shopMember(t){const v=shopVip();return !!v&&(t==null?shopNow():t)<v.until;}
/* the server's word; until it has spoken on this device, what the nation's own record last held */
function shopHeld(n){
  const d=SHOP.doc;
  if(!d){const u=n&&n.cz&&Array.isArray(n.cz.u)?n.cz.u:[];return u.filter(shopIs);}
  const out=[];if(shopOwns('founder'))out.push(...SHOP_IDS.founder,...SHOP_IDS.idpack);if(shopOwns('idpack'))out.push(...SHOP_IDS.idpack);if(shopOwns('bfpack'))out.push(...SHOP_IDS.bfpack);if(shopOwns('orpack'))out.push(...SHOP_IDS.orpack);if(shopOwns('sailpack'))out.push(...SHOP_IDS.sailpack);if(shopOwns('cbpack'))out.push(...SHOP_IDS.cbpack);if(shopOwns('tulippack'))out.push(...SHOP_IDS.tulippack);if(shopOwns('cartopack'))out.push(...SHOP_IDS.cartopack);if(shopOwns('embpack'))out.push(...SHOP_IDS.embpack);if(shopOwns('mayapack'))out.push(...SHOP_IDS.mayapack);if(shopOwns('afripack'))out.push(...SHOP_IDS.afripack);if(shopOwns('beastpack'))out.push(...SHOP_IDS.beastpack);if(shopOwns('winterpack'))out.push(...SHOP_IDS.winterpack);if(shopOwns('sparpack'))out.push(...SHOP_IDS.sparpack);if(shopOwns('valpack'))out.push(...SHOP_IDS.valpack);if(shopOwns('sagapack'))out.push(...SHOP_IDS.sagapack);if(shopOwns('retropack'))out.push(...SHOP_IDS.retropack);if(shopOwns('medpack'))out.push(...SHOP_IDS.medpack);if(shopOwns('floatpack'))out.push(...SHOP_IDS.floatpack);if(shopOwns('banqpack'))out.push(...SHOP_IDS.banqpack);if(shopOwns('glasspack'))out.push(...SHOP_IDS.glasspack);if(shopOwns('talepack'))out.push(...SHOP_IDS.talepack);if(shopOwns('signpack'))out.push(...SHOP_IDS.signpack,...SHOP_IDS.idpack);
  for(const k of Object.values(d.picks||{}))if(SHOP_IDS.vip.includes(k))out.push(k);
  /* the Club's rewards for ranks in Par Pari, opened as a member (2026-12-30-par-pari-club.js) */
  out.push(...pclIds(d.prc));
  /* the epithets of Chancery Cases decided in full (2026-12-20-club-round-four.js) */
  out.push(...cr4Keeps(d));
  return out;
}
/* the player's own nation: the one on screen, or the copy of it a commit is saving (the same seed) */
const shopMine=n=>!!n&&!n.npc&&(n===S.nation||!!(S.nation&&n.seed!=null&&n.seed===S.nation.seed));
UNLOCK_SOURCES.push({earned:n=>shopMine(n)?shopHeld(n):[],
  how:id=>{const u=UNLOCKS[id];if(!u||!SHOP_IDS[u.src])return '';
    if(u.src==='ppclub')return pclHow(id);
    return u.src==='founder'?(shopNow()<shopUntil()?'Part of the Founder’s Package in the Shop.':'Came with the Founder’s Package, which is no longer on sale.')
      :u.src==='idpack'?'Part of the Nation Identity Card Pack in the Shop.':u.src==='orpack'?'Part of the Old Republic Pack in the Shop.':u.src==='sailpack'?'Part of the Age of Sail Pack in the Shop.':u.src==='tulippack'?'Part of the Tulip Mania Pack in the Shop.':u.src==='cartopack'?'Part of the Cartographer’s Pack in the Shop.':u.src==='embpack'?'Part of Embassy Stationery in the Shop.':u.src==='mayapack'?'Part of the Mayan Pack in the Shop.':u.src==='afripack'?'Part of the African Kingdoms Pack in the Shop.':u.src==='winterpack'?(shopNow()<shopWpFrom()?'Part of the Winter Pack in the Shop, on sale from 1 December.':shopNow()<shopWpUntil()?'Part of the Winter Pack in the Shop, until 30 December.':'Came with the Winter Pack, which is no longer on sale.'):u.src==='valpack'?(shopNow()<shopVpFrom()?'Part of the Valentine’s Pack in the Shop, on sale from 1 February.':shopNow()<shopVpUntil()?'Part of the Valentine’s Pack in the Shop, until 14 February.':'Came with the Valentine’s Pack, which is no longer on sale.'):u.src==='sparpack'?'Part of the Spartan Pack in the Shop.':u.src==='sagapack'?'Part of the Saga Pack in the Shop.':u.src==='retropack'?'Part of the Retro Pack in the Shop.':u.src==='medpack'?'Part of the Medieval Pack in the Shop.':u.src==='floatpack'?'Part of the Floating World Pack in the Shop.':u.src==='banqpack'?'Part of the State Banquet Pack in the Shop.':u.src==='glasspack'?'Part of the Stained Glass Pack in the Shop.':u.src==='talepack'?'Part of the Once Upon a Nation Pack in the Shop.':u.src==='signpack'?'Part of the Signature Set in the Shop.':u.src==='beastpack'?'Part of the Bestiary Pack in the Shop.':u.src==='cbpack'?'Part of the Central Bank Pack in the Shop.':u.src==='bfpack'?(shopNow()<shopBfUntil()?'Part of the Black Friday Pack in the Shop, until 30 November.':'Came with the Black Friday Pack, which is no longer on sale.'):'A monthly pick for members of the Chancery Club, in the Shop.';}});
function shopFin(uid){return SHOP.fin.get(uid)||SHOP_NONE;}
/* another player's nation shows a shop cosmetic only on the server's list; a preview on the Shop page shows them all */
czHolds=(f=>function(n,id,raw){
  const u=czU(id);
  if(n&&typeof n==='object'&&SHOP.pvSet.has(n))return u&&SHOP_IDS[u.src]?true:f.call(this,S.nation,id,S.nation&&S.nation.cz);
  if(u&&SHOP_IDS[u.src]&&n&&typeof n==='object'&&!n.npc&&n!==S.nation){const uid=flIdOf(n);return !!uid&&shopFin(uid).has(id);}
  return f.apply(this,arguments);
})(czHolds);
/* what is held joins Customise; what is not stays in the Shop */
function shopEnum(all){const held=new Set(S.nation?shopHeld(S.nation):[]),open=new Set(clubOpenIds(shopNow()));
  for(const ids of Object.values(SHOP_IDS))for(const id of ids)Object.defineProperty(UNLOCKS,id,{enumerable:held.has(id)||!!all&&(UNLOCKS[id].src==='ppclub'?pclOn(id):UNLOCKS[id].src!=='vip'||open.has(id))});}
function shopBump(){czVer++;shopEnum();if(!document.hidden&&S.nation)render();}

/* ── listening: shop/<uid> (the player's own) and finery/ (this region's), both written only by the server ── */
function shopTake(d,cached){
  const was=SHOP.cached;SHOP.doc=d&&typeof d==='object'?d:{};SHOP.cached=!!cached;
  const v=SHOP.doc.vip;VIP_RUNS=v&&Array.isArray(v.runs)?v.runs.filter(r=>r&&typeof r.s==='number'&&typeof r.e==='number').map(r=>[r.s,r.e]):[];
  if(!cached){try{localStorage.setItem(SHOP_KEY+SHOP.uid,JSON.stringify(SHOP.doc));}catch(e){}
    /* a nation founded in another region since: the server moves the public list with it */
    if(SHOP.doc.reg&&S.nation&&SHOP.doc.reg!==S.nation.reg)shopStatus(true);}
  if(!cached)shopGiftsArrived();
  const w=SHOP.wait,wps=w?w.ps||[w.p]:[];if(w&&wps.every(shopSettled)){SHOP.wait=null;for(const q of wps)SHOP.gr[/^vip/.test(q)?'vip':q]=Date.now();
    if(w.p==='bag')toast(`Your basket is paid for: ${shopAnd(wps.map(shopThe))} ${wps.length===1?'is':'are'} yours. Find ${wps.length===1?'it':'them'} in Customise.`);
    /* one pack: wear the lot at once, with an undo (shopWearAll) */
    /* the Signature Set's own moment is its case (2026-12-31-signature-shop.js); without a pack left to choose, this */
    else if(w.p==='pppass')sspArrived();
    else if(SHOP_IDS[w.p]&&w.p!=='vip'&&!(w.p==='signpack'&&nsLeft())&&S.nation&&shopWearPlan(S.nation,w.p).used.length>1){SHOP.wearP=w.p;toast({m:`${cap1(shopThe(w.p))} is yours. Wear all of it at once, or piece by piece in Customise.`,act:{a:'shop-wear',l:'Wear it all'}});}}
  /* the cached copy, then the server's (mostly the same): redraw only for a change, or a map being drawn loses its canvas */
  const sig=JSON.stringify(SHOP.doc);if(sig===SHOP.sig&&w===SHOP.wait){if(was&&!cached&&S.view==='shop'&&!document.hidden)render();return;}SHOP.sig=sig;
  shopBump();
}
/* a gift that has just come: said once on each device that sees it */
function shopGiftsArrived(){
  if(!SHOP.doc||!SHOP.uid)return;
  /* from another nation (gifts), or a pack from the Edictum team (ag {pack: when}: functions/admin.js, pack) */
  const g=Array.isArray(SHOP.doc.gifts)?SHOP.doc.gifts:[],ag=shopAg(),back=shopAgl().filter(x=>!x.on&&Date.now()-x.t<3*864e5);if(!g.length&&!ag.length&&!back.length)return;
  const key='edictum.giftsSeen.'+SHOP.uid;let seen=[];try{seen=JSON.parse(localStorage.getItem(key)||'[]');}catch(e){}if(!Array.isArray(seen))seen=[];
  const fresh=g.filter(x=>x&&x.txn&&!seen.includes(x.txn)).map(x=>({id:x.txn,t:`A gift from ${x.name||'another nation'}: ${SHOP_WHAT[x.p]||'something from the Shop'}. It is yours.`}))
    .concat(ag.filter(([p,t])=>!seen.includes('ag:'+p+':'+t)).map(([p,t])=>({id:'ag:'+p+':'+t,t:`A gift from the Edictum team: ${shopThe(p)}. It is yours: find its pieces in Customise.`})))
    .concat(back.filter(x=>!seen.includes('agx:'+x.p+':'+x.t)).map(x=>({id:'agx:'+x.p+':'+x.t,t:`The Edictum team has taken back ${shopThe(x.p)}. Their letter is in Messages.`})));
  if(!fresh.length)return;
  try{localStorage.setItem(key,JSON.stringify(seen.concat(fresh.map(x=>x.id)).slice(-30)));}catch(e){}
  for(const x of fresh.slice(-2))toast(x.t);
}
/* the packs the Edictum team gave this player that count now: [[pack, when]] */
function shopAg(){const a=SHOP.doc&&SHOP.doc.ag;return a&&typeof a==='object'&&!Array.isArray(a)?Object.entries(a).filter(([p,t])=>typeof t==='number'&&t>0&&SHOP_PRODUCTS.includes(p)):[];}
/* each pack the Edictum team gave this player (on) or took back, oldest first: [{p, on, t}] (functions/shop.js, setGrant) */
function shopAgl(){const a=SHOP.doc&&SHOP.doc.agl;return Array.isArray(a)?a.filter(x=>x&&typeof x.t==='number'&&x.t>0&&SHOP_PRODUCTS.includes(x.p)).map(x=>({p:x.p,on:x.on===true,t:x.t})):[];}
/* the Edictum Team writes a letter for each: a pack given is the player's from then, a pack taken back is not. Never the
   reason the admin wrote, which is for the audit log. */
OFFICES['office-team']={name:'The Edictum Team',chip:'The people who make Edictum',go:['customise','Open Customise'],
  note:'The Edictum Team writes only to you, about your own account, and does not answer letters. To write to the team, use the Help page.',
  about:'Writes when the team gives you a pack from the Shop, or takes one back, and when a one-time sign-in link from the team signs your account in.',
  seal:dmSeal('#f1e4e4','#7a2e2e','<path d="M4 11h16v9H4zM3 8h18v3H3zM12 8v12M12 8c-1.5-3.5-6-3.5-5 0M12 8c1.5-3.5 6-3.5 5 0"/>')};
function shopAgLetter(n,x){
  return x.on?`To the government of ${n.name},

We have given you ${shopThe(x.p)}, with our compliments. It is yours now, as if you had bought it, and nothing is charged.

Its pieces are waiting in Customise. Whatever you choose to wear, other nations will see too.

The Edictum Team`:`To the government of ${n.name},

We have taken back ${shopThe(x.p)} that we gave you. Its pieces are no longer yours to use in Customise.

If you think this is a mistake, write to us from the Help page.

The Edictum Team`;
}
DM_SOURCES.push(n=>shopAgl().map(x=>({peer:'office-team',t:x.t,x:shopAgLetter(n,x)})));
// Keep resolution letters independently of the report, which either party may delete.
const BUG_LETTERS={uid:'',stop:null,list:[]};
function bugLettersListen(){
  if(!S.uid||!S.db||S.mode==='local'||OBS)return;
  if(BUG_LETTERS.uid===S.uid)return;
  if(BUG_LETTERS.stop)BUG_LETTERS.stop();BUG_LETTERS.uid=S.uid;BUG_LETTERS.list=[];
  bgApi().then(api=>{if(!api||BUG_LETTERS.uid!==S.uid)return;BUG_LETTERS.stop=api.letters(list=>{BUG_LETTERS.list=list;render();},()=>{BUG_LETTERS.uid='';});});
}
const BUG_LETTER_WORDS={
  new:'Your report has arrived safely on our desk. The team will take a look.',
  investigating:'The team is examining the matter and attempting to reproduce the problem.',
  waiting:'Our investigation needs a little more information from you. Please see the note below.',
  seen:'The problem is confirmed and has been entered in the Known bugs register. Thank you for bringing it to our attention.',
  progress:'Work on a fix is under way. The wheels of government are turning.',
  fixed:'The problem has been fixed. Thank you for helping us keep Edictum in working order.',
  closed:'The team has closed this report. Please see any note below for the reason.',
  reopened:'You told us it is not fixed yet. The team will look again.'
};
/* the bug desk's train (docs/bug-desk.md part 4): when a fix reaches the game, in the player's own time */
function bgEtaWords(eta,from){
  if(!(eta>0))return 'with the next update';
  if(eta-(from||0)<=30*60e3)return 'in the next few minutes';
  const d=new Date(eta),now=new Date(from||eta),day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime();
  const dd=Math.round((day(d)-day(now))/864e5),hm=fmtTime(d);
  return `at ${hm} ${dd===0?'today':dd===1?'tomorrow':'on '+d.toLocaleDateString([],{weekday:'long',day:'numeric',month:'long'})} (your time)`;
}
function bgLetterWords(l){
  if(l.kind==='reply')return 'The team has replied to your report. The full conversation awaits on the Report a bug page.';
  if(l.kind==='live')return 'The fix is now in the game: the problem you reported has been fixed. Thank you for helping improve Edictum! If the game was open, your browser has refreshed itself. If the problem is still there, let us know by replying to this letter within five days; after that, please send a new report.';
  if(l.kind==='eta')return `The update that carries the fix was delayed. The fix now moves to the game ${bgEtaWords(l.eta,l.t)}. You do not need to do anything.`;
  if(l.st==='train')return `The fix is finished. It moves to the game ${bgEtaWords(l.eta,l.t)}. You do not need to do anything: if the game is open, your browser refreshes itself. If it is still not fixed after that, let us know by replying to this letter.`;
  return BUG_LETTER_WORDS[l.st]||'The problem has been fixed. Thank you for bringing it to our attention.';
}
DM_SOURCES.push(n=>{bugLettersListen();return BUG_LETTERS.list.map(l=>({peer:'office-team',t:l.t,x:`To the government of ${n.name},\n\nRegarding ${l.report?bgTicketId(l.report):'your report'}: “${l.ti}”\n\n${bgLetterWords(l)}${l.x?'\n\n'+l.x:''}\n\nWith thanks,\nThe Edictum Team`,bug:l.report||''}));});
/* each time a one-time sign-in link from the Edictum team signed this account in (functions/once.js, onceLog/{uid}, which
   only its player reads): a letter, so a link opened by someone else does not go unnoticed. Read once per account. */
const ONCEL={uid:'',t:[]};
function onceLogLoad(){
  if(!S.db||!S.uid||ONCEL.uid===S.uid)return;ONCEL.uid=S.uid;ONCEL.t=[];
  try{Promise.resolve(S.db.doc('onceLog/'+S.uid).get()).then(sn=>{const t=sn&&sn.exists?(sn.data()||{}).t:null;ONCEL.t=Array.isArray(t)?t.filter(x=>typeof x==='number'&&x>0):[];if(ONCEL.t.length)render();},()=>{});}catch(e){}
}
function onceLetterText(n){
  return `To the government of ${n.name},

This account was signed in with a one-time link that the Edictum team made for you, on the day of this letter. The link is used up now.

If that was you, there is nothing more to do. So that you can always get back in on your own, open the account panel and check that Google, Discord, Microsoft or your email address is linked.

If it was not you, write to us from the Help page at once.

The Edictum Team`;
}
DM_SOURCES.push(n=>{onceLogLoad();return ONCEL.t.map(t=>({peer:'office-team',t,x:onceLetterText(n)}));});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='shop-gift-to'&&SHOP.gift)SHOP.gift.to=e.target.value;});
function shopConnect(){if(hmQuiet())return;
  if(!S.db||!S.uid)return;
  if(SHOP.uid===S.uid)return;
  if(SHOP.unsub)try{SHOP.unsub();}catch(e){}
  if(SHOP.finUnsub)try{SHOP.finUnsub();}catch(e){}
  /* the status (on sale, prices, the catalogue) is the same for every account: the first connection keeps one the page has
     already loaded, and only a switch to another account asks again, at once */
  const first=!SHOP.uid;
  Object.assign(SHOP,{uid:S.uid,doc:null,sig:'{}',unsub:null,finUnsub:null},first?{}:{cfg:null,statusAt:0});VIP_RUNS=[];czVer++;shopEnum();
  try{const c=JSON.parse(localStorage.getItem(SHOP_KEY+S.uid)||'null');if(c&&typeof c==='object')shopTake(c,true);}catch(e){}
  try{SHOP.unsub=S.db.doc('shop/'+S.uid).as('shop.own').onSnapshot(s=>shopTake(s.exists?s.data():{},false),()=>{});}catch(e){}
  try{SHOP.finUnsub=S.db.collection('finery').where('reg','==',REG.id).as('shop.finery').onSnapshot(qs=>{
    const m=new Map(),cm=new Map(),bx=new Map(),fn=new Map();for(const d of qs.docs){const x=d.data()||{},c=x.c;if(Number.isInteger(x.fno)&&x.fno>0)fn.set(d.id,x.fno);if(Array.isArray(c))m.set(d.id,new Set(c.filter(id=>typeof id==='string'&&shopIs(id))));
      const cl=x.cl;if(cl&&typeof cl==='object'&&typeof cl.s==='string')cm.set(d.id,{s:cl.s,u:+cl.u||0,m:+cl.m||0,f:Array.isArray(cl.f)?cl.f.filter(v=>typeof v==='number'):[],d:cl.d===1});
      /* boxed newspaper advertisements: until when the server vouches for them (functions/shop.js, adbox) */
      if(typeof x.bx==='number'&&isFinite(x.bx)&&x.bx>0)bx.set(d.id,x.bx);}
    const sig=JSON.stringify([[...m].map(([k,v])=>[k,[...v].sort()]),[...cm],[...bx],[...fn]]);SHOP.fin=m;SHOP.cl=cm;SHOP.bx=bx;SHOP.fno=fn;if(sig===SHOP.finSig)return;SHOP.finSig=sig;shopBump();},()=>{});}catch(e){}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{shopConnect();}catch(e){}return r;})(connect);
async function shopApiP(){try{return await Promise.resolve(window.claude&&typeof window.claude.use==='function'?window.claude.use('shop'):null);}catch(e){return null;}}
/* the server wants the nation saved first. A guest can buy seconds after founding one, with that first save still on its way:
   it is sent now, and the question asked once more (a refusal like this comes before anything is done or charged) */
async function shopReq(d){const api=await shopApiP();if(!api)throw Object.assign(new Error('offline'),{code:'unavailable'});
  try{return await api.request(d);}catch(e){if(!e||e.code!=='nation_required'||!S.nation||!S.nation.name)throw e;await flushNow();return api.request(d);}}
function shopStatus(force){
  if(SHOP.statusP||SHOP.cfg&&!force||S.mode!=='world')return SHOP.statusP;
  /* asked once, and after a failure not again for half a minute (the page renders every ten seconds) */
  if(!force&&Date.now()-SHOP.statusAt<30000)return null;SHOP.statusAt=Date.now();
  SHOP.statusP=shopReq({step:'status'}).then(r=>{SHOP.cfg=r&&typeof r==='object'?r:null;if(SHOP.cfg&&isFinite(+SHOP.cfg.now))SHOP.skew=+SHOP.cfg.now-Date.now();if(S.view==='shop')render();})
    .catch(()=>{}).finally(()=>{SHOP.statusP=null;});
  return SHOP.statusP;
}

/* ── buying ── */
function shopSettled(p){return shopClub(p)?shopMember():/^pppass/.test(p)?sspHolds(+p.slice(6)||SPASS.b||SPASS.k):shopOwns(p);}
/* a linked sign-in: the game's own word, or the server's (a Registered Nation) */
function shopLinked(){let a=null;try{a=accountInfo();}catch(e){}return !!S.google||!!(a&&a.kind==='registered');}
function shopDark(){const t=document.documentElement.getAttribute('data-theme');return t?t==='dark':!!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);}
function shopErr(e){
  const c=e&&e.code,m=e&&e.message||'';
  const T={registration_required:'The Chancery Club renews by itself, so it needs a sign-in to manage it with. Link one first (Google, Discord, Microsoft or email). Nothing was charged.'+(SHOP.after?' Your checkout opens by itself as soon as it is linked.':''),
    sale_ended:'The Founder’s Package is no longer on sale. Nothing was charged.',owned:'You already own this.',vip_active:'You are already a member of the Chancery Club.',
    shop_off:'The Bureau of National Finery is not open yet.',shop_unavailable:'The payment service did not answer. Nothing was charged. Try again in a minute.',
    unavailable:'The server could not be reached. Nothing was charged. Check your connection and try again.',nation_required:'Found and save your nation first.',
    banned:'This account is banned, so it cannot buy anything.',not_granted:'Sign in again, then try once more. Nothing was charged.'};
  /* the server names the item for these, which matters in a basket */
  if(m&&['owned','sale_ended','not_on_sale','basket_alone','basket_included','not_yet','pass_member','set_few'].includes(c))return m.replace(/\.?$/,'.')+(/Nothing was charged/.test(m)?'':' Nothing was charged.');
  return T[c]||m||'Something went wrong. Nothing was charged. Try again.';
}
/* ── Your purchases (shop idea 20, 4 Dec 2026): Settings › Account lists what this account paid for, the gifts it gave
   and the gifts it was given, newest first, each with what it cost, any refund or chargeback, and Paddle's invoice for
   what the player paid for (shop steps purchases and invoice, functions/shop.js). Asked only when the player opens it;
   a received gift shows no price, and its invoice is its giver's. ── */
const BUYS={on:false,busy:false,list:null,more:false,err:'',inv:'',url:''};
function buysErr(e){const c=String(e&&e.code||'').replace(/^functions\//,''),m=e&&e.message||'';
  return c==='unavailable'||c==='offline'?'The server could not be reached. Check your connection and try again.':c==='shop_off'?'The Bureau of National Finery is not open yet.':m||'Something went wrong. Try again.';}
function buysName(p){const P=shopCatP(p);return P&&P.name||p;}
function buysRow(x){
  const tag=t=>` <span class="buys-tag">${t}</span>`;
  const names=x.lines.map(l=>esc(buysName(l.p)+(l.p==='pppass'&&x.season?', '+sspName(x.season):''))+(l.r==='approved'?tag('refunded'):l.r==='pending'?tag('refund pending'):'')).join(', ');
  const who=x.who?esc(x.who):'another nation';
  const what=x.gift==='to'?`Gift to ${who}`:x.gift==='from'?`Gift from ${who}`:x.sub?'Membership':x.lines.length>1?'Basket':'Bought';
  const amt=x.gift!=='from'&&typeof x.cur==='string'&&/^[A-Z]{3}$/.test(x.cur)&&Number.isFinite(x.total)?shopMoney(x.cur,x.total):'';
  const busy=BUYS.inv===x.txn;
  const inv=x.invoice?`<button type="button" class="linkish small" data-act="buys-inv" data-txn="${esc(x.txn)}"${busy?' disabled aria-busy="true"':''}>${busy?'Asking Paddle…':'Invoice (PDF)'}</button>`:'';
  return `<li class="buys-r"><span class="buys-d">${esc(shopDate(x.at))}</span><span class="buys-w"><b>${what}</b> · ${names}${x.cb?tag('charged back'):''}</span><span class="buys-a">${esc(amt)}</span><span class="buys-i">${inv}</span></li>`;}
function buysSection(){
  if(OBS||S.mode!=='world')return '';
  const B=BUYS;let body;
  if(!B.on)body='<button type="button" class="btn ghost" data-act="buys-show">Show my purchases</button>';
  else if(!B.list)body=B.busy?'<p class="hint" aria-busy="true">Asking the Bureau…</p>':`<p class="hint" role="alert">${esc(B.err||'Something went wrong. Try again.')}</p><button type="button" class="btn ghost" data-act="buys-show">Try again</button>`;
  else if(!B.list.length)body='<p class="hint">Nothing bought on this account yet, and no gifts received.</p>';
  else body=`<ul class="buys-l">${B.list.map(buysRow).join('')}</ul>${B.more?'<p class="hint">Older purchases are left out here. For a full list, write to support@edictumgame.com.</p>':''}`;
  const ready=B.url?`<p class="hint buys-ready" role="status">Your invoice is ready: <a href="${esc(B.url)}" target="_blank" rel="noopener noreferrer">open the invoice</a>. The link works for about an hour.</p>`:'';
  return `<section class="sg-card" id="set-buys" aria-labelledby="buys-h"><h3 class="sg-ch" id="buys-h">Your purchases</h3>
    <p class="hint fs-hint">What this account has paid for, newest first, gifts included. The invoices come from Paddle, who sells for the Bureau of National Finery; a gift you received shows without its price, and its invoice is its giver’s.</p>
    ${body}${ready}</section>`;}
function buysLoad(){if(BUYS.busy)return;BUYS.on=true;BUYS.busy=true;BUYS.err='';render();
  shopReq({step:'purchases'}).then(r=>{const ok=x=>x&&typeof x.txn==='string'&&/^txn_[a-z0-9]{8,64}$/.test(x.txn)&&Array.isArray(x.lines)&&x.lines.length;
      BUYS.list=Array.isArray(r&&r.list)?r.list.filter(ok):[];BUYS.more=!!(r&&r.more);})
    .catch(e=>{BUYS.err=buysErr(e);}).finally(()=>{BUYS.busy=false;render();});
  try{window.edictumStat&&window.edictumStat('shop_purchases',{});}catch(e){}}
/* the window opens on the tap itself (a browser lets only that one through), then goes to the invoice once Paddle names
   it; where no window opened, a link says the invoice is ready */
function buysInvoice(txn){if(!/^txn_[a-z0-9]{8,64}$/.test(txn||'')||BUYS.inv)return;
  let w=null;try{w=window.open('','_blank');if(w){w.opener=null;try{w.document.title='Your invoice';w.document.body.textContent='Asking Paddle for your invoice…';}catch(e){}}}catch(e){w=null;}
  BUYS.inv=txn;BUYS.url='';render();
  shopReq({step:'invoice',txn}).then(r=>{const u=r&&typeof r.url==='string'&&/^https:\/\//.test(r.url)?r.url:'';
      if(!u)throw Object.assign(new Error('Paddle has no invoice for that purchase yet. Try again later.'),{code:'no_invoice'});
      if(w&&!w.closed)w.location.href=u;else BUYS.url=u;})
    .catch(e=>{try{if(w&&!w.closed)w.close();}catch(x){}toast(buysErr(e));})
    .finally(()=>{BUYS.inv='';render();});
  try{window.edictumStat&&window.edictumStat('shop_invoice',{});}catch(e){}}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="buys-"]');if(!el)return;const a=el.dataset.act;
  if(a==='buys-show')buysLoad();else if(a==='buys-inv')buysInvoice(el.dataset.txn);});
async function shopBuy(p,to,mail){
  /* 'bag': what the basket holds that can be paid for now, in one checkout */
  const ps=p==='bag'?shopBag():null;
  if(SHOP.busy||(ps?!ps.length:!SHOP_PRODUCTS.includes(p)))return;
  SHOP.err='';
  if(S.mode!=='world'){SHOP.err='Reconnect to buy. Nothing was charged.';render();return;}
  /* a guest gives an email address first (gmlOpen), and the checkout opens; the Chancery Club renews by itself, so it needs
     a linked sign-in: its checkout opens by itself once one is linked (within ten minutes) */
  if(!shopLinked()&&!shopClub(p)){if(!mail){gmlOpen({p,to:to||''});return;}}
  else if(!shopLinked()){SHOP.err='link';SHOP.after={p,to:to||'',t:Date.now()};render();try{window.edictumStat&&window.edictumStat('shop_link_prompt',{product:SHOP_PRODUCTS.indexOf(p)});}catch(e){}
    const b=document.querySelector('.ed-acct-b');if(b)b.click();return;}
  SHOP.busy=p;render();
  try{
    const r=await shopReq({...(ps?{step:'checkout',products:ps}:{step:'checkout',product:p,...(to?{to}:{}),...(p==='pppass'?{season:SPASS.b=SPASS.k}:{})}),...(mail?{email:mail}:{})});
    if(r&&r.done){if(ps)shopBagDrop(ps);toast(to?'That gift was already paid for. It is on its way.':ps?'That basket had already been paid for. Everything in it is yours.':'That purchase had already gone through. It is yours.');return;}
    const api=await shopApiP();if(!api)throw Object.assign(new Error(''),{code:'unavailable'});
    SHOP.open={p,txn:r.txn,to:to||'',ps:ps||[p]};
    if(ps)try{window.edictumStat&&window.edictumStat('shop_basket_checkout',{items:ps.length});}catch(e){}
    SHOP.gaPaid='';try{window.edictumStat&&window.edictumStat('shop_checkout_open',{product:SHOP_PRODUCTS.indexOf(p),items:ps?ps.length:1,gift:to?1:0});}catch(e){}
    await api.checkout({txn:r.txn,env:r.env,token:r.token,auth:typeof r.auth==='string'?r.auth:'',email:typeof r.email==='string'?r.email:'',theme:shopDark()?'dark':'light',onEvent:e=>shopEvent(p,e,to,ps)});
    if(p==='founder'||ps&&ps.includes('founder'))shopCutoffTimer();
  }catch(e){SHOP.open=null;if(e&&/^email_/.test(e.code||'')){SHOP.busy='';gmlOpen({p,to:to||'',err:mail?e.message:''});return;}SHOP.err=shopErr(e);}
  finally{SHOP.busy='';render();}
}
/* in the order they joined: Google Analytics counts a product by its place here (shopSeen, shopEvent), so a new one goes at the end */
const SHOP_PRODUCTS=['founder','idpack','vip','vipyear','giftvip','bfpack','orpack','sailpack','cbpack','tulippack','cartopack','embpack','mayapack','afripack','beastpack','winterpack','sparpack','valpack','vipq','sagapack','retropack','medpack','floatpack','banqpack','glasspack','signpack','pppass','talepack'];
/* an optional product (the Club yearly, a month of it as a gift) is offered once the server has its price */
function shopSells(p){const c=SHOP.cfg;return !!(c&&c.on&&c.prices&&c.prices[p])&&shopWin(p);}
/* a product's sale window, the catalogue's from and until (UTC, by the server's clock): the Winter Pack from 1 December
   until the end of 30 December, the Black Friday Pack until the end of 30 November. The Founder's Package keeps its own
   rule (shopUntil, its two hours' grace) */
function shopWin(p,t){const c=shopCat(),P=c&&c.products&&c.products[p];if(!P||p==='founder')return true;const now=t==null?shopNow():t,f=Date.parse(P.from),u=Date.parse(P.until);return !(isFinite(f)&&now<f)&&!(isFinite(u)&&now>=u);}
function shopWpFrom(){const c=shopCat(),v=c&&c.products&&c.products.winterpack&&Date.parse(c.products.winterpack.from);return isFinite(v)?v:Date.UTC(2026,11,1);}
function shopWpUntil(){const c=shopCat(),v=c&&c.products&&c.products.winterpack&&Date.parse(c.products.winterpack.until);return isFinite(v)?v:Date.UTC(2026,11,31);}
const shopClub=p=>p==='vip'||p==='vipyear'||p==='vipq';
const SHOP_WHAT={signpack:'the Signature Set',founder:'the Founder’s Package',idpack:'the Nation Identity Card Pack',giftvip:'a month of The Chancery Club'};
/* the nation a purchase came from as a gift, if it did */
function shopGiftFrom(p){if(shopAg().some(([k])=>k===p))return 'the Edictum team';const g=(SHOP.doc&&Array.isArray(SHOP.doc.gifts)?SHOP.doc.gifts:[]).filter(x=>x&&x.p===p);return g.length?g[g.length-1].name||'another nation':'';}
function shopEvent(p,e,to,ps){
  if(!e)return;ps=ps||[p];
  /* a gift: nothing is awaited here, the server hands it to the other nation once Paddle confirms it */
  if(to){if(e.name==='checkout.completed'){SHOP.open=null;SHOP.gift=null;SHOP.sent={p,name:nameOf(to)};render();setTimeout(()=>shopCheck(true),6000);}
    else if(e.name==='checkout.closed'){SHOP.open=null;render();}
    else if(e.name==='checkout.error'){SHOP.err='The checkout reported a problem. Nothing is charged unless Paddle sends you a receipt. Try again.';render();}
    return;}
  if(e.name==='checkout.completed'){SHOP.wait={p,ps,t:Date.now()};SHOP.open=null;if(p==='bag')shopBagDrop(ps);render();for(const ms of [5000,20000,60000])setTimeout(()=>{if(SHOP.wait&&SHOP.wait.p===p)shopCheck(true);},ms);}
  /* closed without paying: no "checkout was opened" for it on this device, and the server is asked to drop it everywhere */
  else if(e.name==='checkout.closed'){SHOP.open=null;if(!(SHOP.wait&&SHOP.wait.p===p)){for(const q of ps)SHOP.shut[q]=shopNow();shopCheck(true);}render();}
  else if(e.name==='checkout.error'){SHOP.err='The checkout reported a problem. Nothing is charged unless Paddle sends you a receipt. Try again.';render();}
}
/* ── the shop's funnel (shop idea 22, 4 Dec 2026): the Shop opened, a product's drawer, a pack from another nation's
   page, each told to the server once a day (shop step seen; the admin portal's Shop statistics count them with the
   checkouts and payments the server keeps) and, where the player allowed statistics, to Google Analytics. Nothing
   waits on it and a failure is dropped. ── */
function shopSeen(what,p){
  if(S.mode!=='world'||!S.nation||OBS)return;
  const day=new Date().toISOString().slice(0,10),k=what+(p?'.'+p:'');SHOP.seen=SHOP.seen||{};if(SHOP.seen[k]===day)return;SHOP.seen[k]=day;
  setTimeout(()=>{shopReq({step:'seen',what,...(p?{p}:{})}).catch(()=>{});
    try{window.edictumStat&&window.edictumStat('shop_'+what,p?{product:SHOP_PRODUCTS.indexOf(p)}:{});}catch(e){}},0);}
/* the checkout paid or closed unpaid (Google Analytics) */
shopEvent=(f=>function(p,e,to,ps){
  try{if(e&&window.edictumStat){const at={product:SHOP_PRODUCTS.indexOf(p),items:(ps||[p]).length,gift:to?1:0};
    if(e.name==='checkout.completed'){SHOP.gaPaid=p;window.edictumStat('shop_checkout_paid',at);}
    else if(e.name==='checkout.closed'&&SHOP.gaPaid!==p)window.edictumStat('shop_checkout_closed',at);}}catch(x){}
  return f.apply(this,arguments);})(shopEvent);
/* the checkout cannot run past the end of the sale: it closes at the cutoff (a payment already made in time counts) */
function shopCutoffTimer(){
  clearTimeout(SHOP.closeT);const ms=shopUntil()-shopNow();if(!(ms>0&&ms<2*DAY))return;
  SHOP.closeT=setTimeout(async()=>{if(!SHOP.open||!(SHOP.open.ps||[SHOP.open.p]).includes('founder'))return;const api=await shopApiP();if(api)api.close();SHOP.open=null;
    SHOP.err='The Founder’s Package sale has ended, so the checkout was closed. A payment that went through before the end still counts.';render();},ms);
}
/* asks the server to look at Paddle again, for a payment its notifications have not brought yet */
function shopCheck(auto){
  if(SHOP.checking||S.mode!=='world')return;SHOP.checking=true;if(!auto)SHOP.err='';render();
  shopReq({step:'refresh'}).catch(e=>{if(!auto)SHOP.err=e&&e.code==='quota_exceeded'?e.message:shopErr(e);}).finally(()=>{SHOP.checking=false;render();});
}
async function shopPortal(){
  /* the tab opens with the click, so no pop-up blocker stops it; the link follows */
  let w=null;try{w=window.open('','_blank');}catch(e){}
  try{const r=await shopReq({step:'portal'});if(!r||!r.url)throw new Error('Paddle did not send a link. Try again.');
    if(w){try{w.opener=null;}catch(e){}w.location.href=r.url;}else location.href=r.url;}
  catch(e){if(w)try{w.close();}catch(x){}SHOP.err=shopErr(e);render();}
}
async function shopResume(){
  SHOP.busy='resume';render();
  try{await shopReq({step:'resume'});toast('Your membership carries on. It renews as before.');}catch(e){SHOP.err=shopErr(e);}finally{SHOP.busy='';render();}
}
async function shopSeal(id){
  if(SHOP.busy||id&&id!=='auto'&&!SEAL_INFO[id])return;SHOP.busy='seal';SHOP.err='';render();
  try{await shopReq({step:'seal',id});toast(id==='auto'?'The best seal you hold shows beside your nation’s name, and moves up as your months add up.':id?`The ${SEAL_INFO[id].n} now shows beside your nation’s name.`:'No seal shows beside your nation’s name now.');}catch(e){SHOP.err=shopErr(e);}finally{SHOP.busy='';render();}
}
async function shopPick(id){
  if(SHOP.busy||!SHOP_IDS.vip.includes(id))return;SHOP.busy='pick';SHOP.err='';render();
  try{await shopReq({step:'pick',key:id});toast({m:`${cap1(UNLOCKS[id].n)} is yours to keep. Find it in Customise.`,links:[{kind:'unlock',id}]});}catch(e){SHOP.err=shopErr(e);}finally{SHOP.busy='';render();}
}
function shopDrClose(){if(!SHOP.dr)return;const p=SHOP.dr;SHOP.dr='';if(SHOP.gift&&SHOP.gift.p===p)SHOP.gift=null;render();requestAnimationFrame(()=>{const b=document.querySelector(`.shop-cd-open[data-p="${p}"]`)||document.querySelector('[data-act="shop-open"][data-p="'+p+'"]');if(b)b.focus({preventScroll:true});});}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SHOP.dr&&(S.view==='shop'||S.view==='map')){e.preventDefault();shopDrClose();}});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='shop-sort'){const v=SHOP_SORTS.some(([k])=>k===t.value)?t.value:'';SHOP.sort=v;shopLsSet('sort',v);render();requestAnimationFrame(()=>{const s=document.getElementById('shop-sort');if(s)s.focus({preventScroll:true});});}});
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='shop-small-d')SHOP.small=e.target.open;},true);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="shop-"]');if(!el)return;const a=el.dataset.act;
  if(a==='shop-buy')shopBuy(el.dataset.p);
  else if(a==='shop-bag')shopBagAdd(el.dataset.p);
  else if(a==='shop-bag-del')shopBagDel(el.dataset.p);
  else if(a==='shop-bag-clear'){SHOP.bag=[];shopBagSave();render();const d=document.querySelector('.shop-dr');if(d)d.focus({preventScroll:true});}
  else if(a==='shop-gift-open'){SHOP.gift=SHOP.gift&&SHOP.gift.p===el.dataset.p?null:{p:el.dataset.p,to:''};SHOP.sent=null;render();}
  else if(a==='shop-gift-buy'){const to=SHOP.gift&&SHOP.gift.to;if(!to){SHOP.err='Choose the nation the gift is for.';render();}else shopBuy(el.dataset.p,to);}
  else if(a==='shop-plan'){SHOP.plan=['year','quarter'].includes(el.dataset.v)?el.dataset.v:'month';render();}
  else if(a==='shop-sent-ok'){SHOP.sent=null;render();}
  else if(a==='shop-check')shopCheck(false);
  else if(a==='shop-portal')shopPortal();
  else if(a==='shop-resume')shopResume();
  else if(a==='shop-pick')shopPick(el.dataset.id);
  else if(a==='shop-seal')shopSeal(el.dataset.id||'');
  else if(a==='shop-dismiss'){SHOP.err='';render();}
  else if(a==='shop-spot-try')spotTry(el.dataset.id,el.dataset.k);
  else if(a==='shop-spot-pack')spotPack(el.dataset.p);
  else if(a==='shop-wear')shopWearAll(el.dataset.p||SHOP.wearP);
  else if(a==='shop-wear-undo')shopWearUndo();
  else if(a==='shop-open'){const p=el.dataset.p;if(p==='vip'){SHOP.dr='';SHOP.tab='club';go('shop');return;}SHOP.drNew=!SHOP.dr;SHOP.dr=p;SHOP.pc=el.dataset.id||'';if(S.view!=='shop'&&S.view!=='map')go('shop');else render();requestAnimationFrame(()=>{const d=document.querySelector('.shop-dr');if(d)d.focus({preventScroll:true});});}
  else if(a==='shop-close')shopDrClose();
  else if(a==='shop-wish'){const p=el.dataset.p;SHOP.wish.has(p)?SHOP.wish.delete(p):SHOP.wish.add(p);shopLsSet('wish',[...SHOP.wish]);render();}
  else if(a==='shop-cert-print')shopCertPrint();
  else if(a==='shop-cert-dl')shopCertDownload();
  else if(a==='shop-cert'){S.muHall='entrance';S.museumFor=null;go('museum');}
});

/* ── the founder's finery, and the Chancery Club's collection, drawn ── */
const SHOP_BRASS='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 .6 7.4 4.1 11.2 4.3 8.3 6.7 9.3 10.4 6 8.3 2.7 10.4 3.7 6.7.8 4.3 4.6 4.1Z" fill="currentColor"/></svg>';
const FOUNDER_PILL=`<span class="founder-pill" title="Founding Supporter: among the first to help write the world of Edictum">${SHOP_BRASS}Founding Supporter</span>`;
const FOUNDER_DOT=`<span class="founder-pill sm" title="Founding Supporter: among the first to help write the world of Edictum">${SHOP_BRASS}<span class="founder-sr">Founding Supporter</span></span>`;
/* beside a name: only a badge the server vouches for (cz checks it), and on every founder's nation (see cz below) */
/* a founder's number: the player's own from shop/, anyone else's from their finery/ (both written by the server) */
function founderNo(n){if(!n||typeof n!=='object'||n.npc)return 0;if(shopMine(n))return +(SHOP.doc&&SHOP.doc.fno)||0;const uid=flIdOf(n);return uid&&SHOP.fno?SHOP.fno.get(uid)||0:0;}
const founderNoTxt=no=>'No. '+String(no).padStart(4,'0');
function founderPill(n,sm){const no=founderNo(n),mine=shopMine(n)?1:0,t='Founding Supporter'+(no?' '+founderNoTxt(no):'')+': among the first to help write the world of Edictum. Select to learn more.';
  return sm?`<span class="founder-pill sm" role="button" tabindex="0" data-fno="${no}" data-mine="${mine}" title="${esc(t)}">${SHOP_BRASS}<span class="founder-sr">${esc(t)}</span></span>`
    :`<span class="founder-pill" role="button" tabindex="0" data-fno="${no}" data-mine="${mine}" title="${esc(t)}">${SHOP_BRASS}Founding Supporter${no?`<span class="founder-no">${founderNoTxt(no)}</span>`:''}</span>`;}
function shopBadge(n,sm){let b='';try{b=n&&typeof n==='object'&&!n.npc?cz(n).bg:'';}catch(e){}return b==='bg-founder'?founderPill(n,sm):b==='bg-signet'?nsSignet(sm):'';}
/* a founder always wears the Founding Supporter badge: whoever holds it, by the server's word (the player's own shop/, or
   finery/ for anyone else), shows it whatever Customise says, on the card, in the map's hover card, in Messages and in the
   Assembly (the Community Board marks founders on the server). A preview in the Shop wears it only when it puts it on. */
const FDR_SEEN=new WeakSet();/* each memoised look is checked once (cz() keeps one per nation until the finery changes) */
cz=(f=>function(n){const v=f.apply(this,arguments);if(!v||!n||typeof n!=='object'||FDR_SEEN.has(v))return v;FDR_SEEN.add(v);
  if(v.bg!=='bg-founder'&&!n.npc&&!SHOP.pvSet.has(n)&&czHolds(n,'bg-founder',n.cz))v.bg='bg-founder';return v;})(cz);
hero=(f=>function(n){const h=f.apply(this,arguments),b=shopBadge(n);return b?h.replace(/(<span class="cat-pill">[^<]*<\/span>)/,'$1'+b):h;})(hero);
asmWho=(f=>function(id){const h=f.apply(this,arguments);let x=null;try{x=asmRecs().find(r=>r.id===id);}catch(e){}return x?h+shopBadge(x.n,1):h;})(asmWho);
/* the Chancery seal a nation shows: its player's choice, vouched for by the server (the player's own shop/, everyone
   else's finery/ cl), and only while held (the plain seal ends with the membership; the others are kept) */
function clubSealOf(n){
  if(!n||typeof n!=='object'||n.npc)return null;const t=shopNow();
  if(shopMine(n)){const d=SHOP.doc;if(!d||!d.vip)return null;const id=clubSealAuto(d)?clubSealBest(d.vip,t):d.seal;
    return id&&clubSealHeld(id,d.vip,t)?{id,m:clubTenure(d.vip,t)}:null;}
  const uid=flIdOf(n),cl=uid?SHOP.cl.get(uid):null;if(!cl)return null;const v={until:cl.u,m:cl.m,f:cl.f},id=cl.d?clubSealBest(v,t):cl.s;
  return id&&clubSealHeld(id,v,t)?{id,m:clubTenure(v,t)}:null;
}
function clubSealPill(x,sm){
  const i=SEAL_INFO[x.id];if(!i)return '';const need=clubSeals()[x.id]||0;
  const tip=need?`${i.n}: ${need>=24?'two years':need+' months'} or more in the Chancery Club`:'A member of the Chancery Club';
  const lbl=need?`Chancery Club · ${need>=24?'two years':need+' months'}`:'Chancery Club';
  return `<span class="club-seal${sm?' sm':''}" data-seal="${esc(x.id.slice(4))}" title="${esc(tip)}">${clubSealSVG(x.id)}<span class="${sm?'founder-sr':'club-seal-l'}">${esc(sm?tip:lbl)}</span></span>`;
}
shopBadge=(f=>function(n,sm){const b=f.apply(this,arguments);let x=null;try{x=clubSealOf(n);}catch(e){}return x?b+clubSealPill(x,sm):b;})(shopBadge);
/* the small marks beside a nation known only by its id (a treaty's other side): none for a computer nation */
function idBadge(id){try{const x=findNation(id);return x&&!x.npc?shopBadge(x.n,1):'';}catch(e){return '';}}
/* "Whose is that?": a tap on a founder's badge says what it is, and where it comes from */
function founderPopClose(){const p=document.getElementById('fdr-pop');if(p)p.remove();}
function founderPop(el){
  founderPopClose();const no=+el.dataset.fno||0,mine=el.dataset.mine==='1',open=shopNow()<shopUntil();
  const p=document.createElement('div');p.id='fdr-pop';p.className='fdr-pop';p.setAttribute('role','dialog');p.setAttribute('aria-label','Founding Supporter');
  p.innerHTML=`<p class="fdr-pop-h">${SHOP_BRASS}Founding Supporter${no?' · '+founderNoTxt(no):''}</p><p>${mine?'That is you: one of the first nations to back Edictum.':'One of the first nations to back Edictum'+(no?`, and the ${esc(ordinal(no))} to do so`:'')+'.'} Founders wear a brass badge, the First Edition banner and a gilt edge on their land, and their names are on the Founders’ Wall in every museum.</p>`+
    `<p class="hint">${open?'The Founder’s Package is on sale until 1 February 2027, and never again after that.':'The Founder’s Package is no longer sold.'}</p><div class="row">${open&&!mine?'<button type="button" class="btn sm" data-act="fdr-shop">See the Founder’s Package</button>':''}<button type="button" class="linkish small" data-act="fdr-wall">The Founders’ Wall</button><button type="button" class="linkish small" data-act="fdr-x">Close</button></div>`;
  document.body.appendChild(p);const r=el.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
  let x=Math.min(innerWidth-w-8,Math.max(8,r.left)),y=r.bottom+8;if(y+h>innerHeight-8)y=Math.max(8,r.top-h-8);p.style.left=x+'px';p.style.top=y+'px';
  try{window.edictumStat&&window.edictumStat('founder_badge_tap',{mine:mine?1:0});}catch(e){}
  const b=p.querySelector('button');if(b)b.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
  const pill=e.target.closest&&e.target.closest('.founder-pill[role="button"]');
  if(pill&&!pill.closest('.shop-pv,.cz-tile,.shop-cd,.fdr-pop')){e.preventDefault();e.stopPropagation();founderPop(pill);return;}
  const a=e.target.closest&&e.target.closest('[data-act^="fdr-"]');
  if(a){const k=a.dataset.act;founderPopClose();if(k==='fdr-shop'){SHOP.dr='founder';SHOP.drNew=true;go('shop');}else if(k==='fdr-wall'){S.muHall='entrance';S.museumFor=null;go('museum');requestAnimationFrame(()=>{const w=document.getElementById('fwall');if(w)w.scrollIntoView({block:'start'});});}return;}
  if(!(e.target.closest&&e.target.closest('#fdr-pop')))founderPopClose();
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')founderPopClose();else if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.classList&&e.target.classList.contains('founder-pill')&&e.target.getAttribute('role')==='button'){e.preventDefault();founderPop(e.target);}});
/* the card's design: a class on the card, the rank's border untouched */
czHeroCls=(f=>function(n){const c=cz(n).cd;return f.apply(this,arguments)+(c?' '+c:'');})(czHeroCls);
czStampArt=(f=>function(s,n){
  if(s==='s-adinkra'){/* stamped as adinkra cloth is: the Adinkrahene, three rings, chief of the symbols, beside the words */
    return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-4 88 48)"><g fill="none" stroke="#7a3b12"><rect x="4" y="4" width="168" height="88" rx="10" stroke-width="3"/><rect x="10" y="10" width="156" height="76" rx="6" stroke-width="1" stroke-dasharray="3 2.5"/>
<circle cx="44" cy="48" r="26" stroke-width="4"/><circle cx="44" cy="48" r="16" stroke-width="4"/><circle cx="44" cy="48" r="6" stroke-width="4"/></g>
<g fill="#7a3b12"><text x="118" y="44" text-anchor="middle" class="cz-st-big" font-size="14" letter-spacing="1.5">STAMPED</text><text x="118" y="60" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="11">in the royal cloth</text>
<text x="118" y="74" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="5" letter-spacing="1.4">· ADINKRAHENE ·</text></g></g></svg>`;}
  if(s==='s-onebulb'){/* the auctioneer's oval, with a tulip either side */
    const tl=x=>`<g transform="translate(${x} 47)"><path d="M-6,-8C-7,-2 -5,3 -2,4.6C-.8,5.2 .8,5.2 2,4.6C5,3 7,-2 6,-8L3,-4L0,-10.5L-3,-4Z"/><path d="M0,5V14" fill="none" stroke="#a3122a" stroke-width="1.6"/></g>`;
    return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-5 88 48)"><g fill="none" stroke="#a3122a"><ellipse cx="88" cy="48" rx="83" ry="42" stroke-width="3"/><ellipse cx="88" cy="48" rx="76" ry="35" stroke-width="1"/></g>
<g fill="#a3122a">${tl(30)}${tl(146)}<text x="88" y="42" text-anchor="middle" class="cz-st-big" font-size="20" letter-spacing="3">SOLD</text><text x="88" y="58" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="11.5">for one bulb</text>
<text x="88" y="72" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="5" letter-spacing="1.4">· BULB EXCHANGE · 1637 ·</text></g></g></svg>`;}
  if(s==='s-firsted'){const id='czs'+(++czSeq);
    return `<svg viewBox="0 0 168 96" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b5714"/><stop offset=".45" stop-color="#b68b2e"/><stop offset=".7" stop-color="#8c6519"/><stop offset="1" stop-color="#a77d24"/></linearGradient></defs>
<g fill="none" stroke="url(#${id})"><rect x="3" y="3" width="162" height="90" rx="4" stroke-width="3"/><rect x="9" y="9" width="150" height="78" rx="2" stroke-width=".9"/><rect x="12" y="12" width="144" height="72" rx="1.5" stroke-width=".5" stroke-dasharray="1.2 1.6"/></g>
<g fill="url(#${id})"><text x="84" y="45" text-anchor="middle" class="cz-st-big" font-size="20" letter-spacing="2.4">ENACTED</text><path d="M30,56H138" stroke="url(#${id})" stroke-width=".9"/>
<text x="84" y="72" text-anchor="middle" class="cz-st-roman" font-size="10.5" letter-spacing="2.4">· FIRST EDITION ·</text><path d="${czStarPts(19,38,8,3.8,1.6)}${czStarPts(149,38,8,3.8,1.6)}"/></g></svg>`;}
  if(s==='s-sold'){const id='czs'+(++czSeq);
    return `<svg viewBox="0 0 176 96" aria-hidden="true"><defs><filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -3 1.6" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter></defs>
<g filter="url(#${id})" transform="rotate(-7 88 48)" fill="#b3122a" stroke="#b3122a"><rect x="10" y="14" width="156" height="68" rx="6" fill="none" stroke-width="4"/><rect x="17" y="21" width="142" height="54" rx="3" fill="none" stroke-width="1.2"/>
<text x="88" y="62" text-anchor="middle" class="cz-st-big" font-size="34" letter-spacing="6" stroke="none">SOLD</text><text x="88" y="72" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="6.4" letter-spacing="2" stroke="none">· BLACK FRIDAY · NO RETURNS ·</text></g></svg>`;}
  if(s==='s-backed'){/* a coin's reeded edge round the bank's columns, and the promise */
    const R=Array.from({length:48},(_,k)=>{const a=k*Math.PI/24;return `M${(48+Math.cos(a)*33).toFixed(1)},${(48+Math.sin(a)*33).toFixed(1)}L${(48+Math.cos(a)*37).toFixed(1)},${(48+Math.sin(a)*37).toFixed(1)}`;}).join('');
    return `<svg viewBox="0 0 176 96" aria-hidden="true"><g fill="none" stroke="#2f5d46"><path d="${R}" stroke-width="1.1"/><circle cx="48" cy="48" r="30" stroke-width="2.2"/><circle cx="48" cy="48" r="26" stroke-width=".7"/></g>
<g fill="#2f5d46"><path d="M32,40L48,30L64,40Z"/><path d="M33,42H63V44.5H33ZM31,62H65V66H31Z"/><path d="M35.5,46H39.5V60H35.5ZM42,46H46V60H42ZM50,46H54V60H50ZM56.5,46H60.5V60H56.5Z"/>
<text x="128" y="47" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="14" letter-spacing="1.5">FULLY</text><text x="128" y="63" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="14" letter-spacing="1.5">BACKED</text>
<text x="128" y="74" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="4" textLength="70" lengthAdjust="spacingAndGlyphs">BY THE RESERVES OF THE CENTRAL BANK</text><path d="M92,30H164M92,79H164" stroke="#2f5d46" stroke-width="1.1"/></g></svg>`;}
  if(s==='s-charted'){/* a compass card, its points shaded on one side, and the sea under the word */
    const P=(a,r)=>`${(45+Math.sin(a)*r).toFixed(1)},${(48-Math.cos(a)*r).toFixed(1)}`,pt=(a,r)=>`<path d="M45,48L${P(a-Math.PI/8,r*.3)}L${P(a,r)}Z"/><path d="M45,48L${P(a+Math.PI/8,r*.3)}L${P(a,r)}Z" fill-opacity=".45"/>`,q=Math.PI/4;
    return `<svg viewBox="0 0 176 96" aria-hidden="true"><g fill="none" stroke="#1d3b5c"><circle cx="45" cy="48" r="38" stroke-width="2.4"/><circle cx="45" cy="48" r="31" stroke-width=".8"/>${Array.from({length:32},(_,k)=>`<path d="M${P(k*Math.PI/16,k%2?33:32)}L${P(k*Math.PI/16,36)}" stroke-width="${k%8?.7:1.6}"/>`).join('')}</g>
<g fill="#1d3b5c">${[1,3,5,7].map(k=>pt(k*q,20)).join('')}${[0,2,4,6].map(k=>pt(k*q,29)).join('')}<circle cx="45" cy="48" r="2.6" fill="#fff" stroke="#1d3b5c"/>
<text x="131" y="52" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="15" textLength="74" lengthAdjust="spacingAndGlyphs">CHARTED</text><text x="131" y="62" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="4.6" textLength="72" lengthAdjust="spacingAndGlyphs">BY ORDER OF THE ADMIRALTY</text></g><g fill="none" stroke="#1d3b5c" stroke-width="1.2"><path d="M94,35H168"/>${[69,74].map((y,k)=>`<path d="M94,${y}q4.6,-4 9.2,0${'t9.2,0'.repeat(7)}" stroke-opacity="${k?.55:1}"/>`).join('')}</g></svg>`;}
  if(s==='s-senatus'){const id='czs'+(++czSeq);
    return `<svg viewBox="0 0 176 96" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a1440"/><stop offset=".5" stop-color="#7a2a6a"/><stop offset="1" stop-color="#4a1440"/></linearGradient></defs>
<g fill="none" stroke="url(#${id})"><path d="M10,10H166V86H10Z" stroke-width="3"/><path d="M16,16H160V80H16Z" stroke-width=".9"/></g>
<g fill="url(#${id})"><path d="M88,18L108,30H68Z"/><rect x="68" y="31" width="40" height="2.4"/>${[72,80,88,96,104].map(x=>`<rect x="${x-1.6}" y="35" width="3.2" height="14"/>`).join('')}<rect x="66" y="49" width="44" height="2.6"/>
<text x="88" y="66" text-anchor="middle" class="cz-st-roman" font-size="10.5" letter-spacing="2">SENATVS CONSVLTVM</text><text x="88" y="76" text-anchor="middle" class="cz-st-roman" font-size="6.4" letter-spacing="3">· S · P · Q ·</text></g></svg>`;}
  if(s==='s-approved'||s==='s-dispatch'){const id='czs'+(++czSeq),tex=`<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${s==='s-approved'?11:5}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -3.2 2.9" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>`;
    if(s==='s-approved')return `<svg viewBox="0 0 176 100" aria-hidden="true" class="cz-ink-navy"><defs>${tex}</defs><g filter="url(#${id})" fill="currentColor" stroke="currentColor" transform="rotate(-4 88 50)"><rect x="4" y="6" width="168" height="88" rx="3" fill="none" stroke-width="2.6"/><rect x="9" y="11" width="158" height="78" rx="1.5" fill="none" stroke-width=".8"/><text x="88" y="40" text-anchor="middle" class="cz-st-mono" font-size="14.5" stroke="none" letter-spacing="1.4">READ AND APPROVED</text><path d="M22,50H154" stroke-width="1"/><text x="76" y="72" text-anchor="middle" class="cz-st-it" font-size="11" stroke="none">for the Chancery</text><path d="M130,70l6,7 14,-17" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
    const ring='BY DISPATCH · '+String((n&&n.name)||'').toUpperCase().slice(0,22)+' · ',fs=Math.max(4.4,Math.min(7,236/(ring.length*.74))).toFixed(2);let bars='';
    for(let k=0;k<5;k++){let d=`M118,${30+k*10}`;for(let x=118;x<184;x+=10)d+='q2.5,-3 5,0t5,0';bars+=`<path d="${d}" fill="none" stroke-width="1.7"/>`;}
    return `<svg viewBox="0 0 190 104" aria-hidden="true" class="cz-ink-post"><defs>${tex}<path id="${id}p" d="M60,52m-45,0a45,41 0 1,1 90,0a45,41 0 1,1 -90,0"/></defs><g filter="url(#${id})" fill="currentColor" stroke="currentColor"><ellipse cx="60" cy="52" rx="55" ry="49" fill="none" stroke-width="2.4"/><ellipse cx="60" cy="52" rx="35" ry="31" fill="none" stroke-width="1.1"/><text font-size="${fs}" stroke="none" class="cz-st-mono" letter-spacing=".5"><textPath href="#${id}p">${esc(ring)}</textPath></text><rect x="45" y="41" width="30" height="21" rx="1.5" fill="none" stroke-width="1.7"/><path d="M45,42.5L60,54L75,42.5" fill="none" stroke-width="1.7" stroke-linejoin="round"/>${bars}</g></svg>`;}
  if(s==='s-chancery'){const id='czs'+(++czSeq),ring='SEALED IN CHANCERY · '+String((n&&n.name)||'').toUpperCase().slice(0,24)+' · ',fs=Math.max(4.2,Math.min(6.4,236/(ring.length*.74))).toFixed(2);
    return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="${id}" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#9b3a4f"/><stop offset=".65" stop-color="#6e1f33"/><stop offset="1" stop-color="#43101e"/></radialGradient><path id="${id}p" d="M60,60m-40,0a40,40 0 1,1 80,0a40,40 0 1,1 -80,0"/></defs>
<circle cx="60" cy="60" r="56" fill="url(#${id})"/><circle cx="60" cy="60" r="47" fill="none" stroke="#f0cfd8" stroke-opacity=".55" stroke-width="1"/><circle cx="60" cy="60" r="33" fill="none" stroke="#f0cfd8" stroke-opacity=".55" stroke-width=".8"/>
<text font-size="${fs}" fill="#f6dfe6" fill-opacity=".85" class="cz-st-roman"><textPath href="#${id}p">${esc(ring)}</textPath></text>
<path d="M60,40C55,48 52,56 53,66L60,80L67,66C68,56 65,48 60,40Z" fill="#f6dfe6" fill-opacity=".85"/><path d="M60,44V76" stroke="#6e1f33" stroke-width="1"/></svg>`;}
  return f.apply(this,arguments);
})(czStampArt);
czPatSVG=(f=>function(p,seed,mini){
  if(p==='p-herringbone'||p==='p-trellis'){const id='czp'+(++czSeq),T=(w,h,body)=>`<defs><pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${body}</pattern></defs><rect width="1000" height="320" fill="url(#${id})" stroke="none"/>`;
    const b=p==='p-herringbone'?T(40,14,'<path d="M0,14L20,-6M0,28L20,8M0,42L20,22M20,-20L40,0M20,-6L40,14M20,8L40,28"/><path d="M20,0V14" stroke-opacity=".35"/>')
      :T(48,48,'<path d="M0,0L48,48M48,0L0,48"/>'+[[24,24],[0,0],[48,0],[0,48],[48,48]].map(([x,y])=>`<circle cx="${x}" cy="${y-3.6}" r="2.6"/><circle cx="${x}" cy="${y+3.6}" r="2.6"/><circle cx="${x-3.6}" cy="${y}" r="2.6"/><circle cx="${x+3.6}" cy="${y}" r="2.6"/><circle cx="${x}" cy="${y}" r="1.1" fill="currentColor"/>`).join(''));
    return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${b}</g></svg>`;}
  if(p==='p-barcode'){/* a run of bars of every width, and the digits under them */
    const r=rng(seed||29);let b='',x=0;while(x<1000){const w=1+Math.floor(r()*4)*1.6,gap=1+Math.floor(r()*3)*1.8;b+=`<rect x="${x.toFixed(1)}" y="24" width="${w.toFixed(1)}" height="250"/>`;x+=w+gap;}
    let d='';for(let k=0;k<40;k++)d+=Math.floor(r()*10);
    return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="currentColor" opacity=".9">${b}</g><text x="1000" y="304" text-anchor="end" font-family="'IBM Plex Mono',monospace" font-size="22" letter-spacing="9" fill="currentColor">${d}</text></svg>`;}
  if(p==='p-kente'){/* strip-woven kente: narrow strips side by side, each with its own run of blocks, bars and a lozenge */
    let b='';for(let st=0,x=0;x<1000;st++,x+=50){const o=st%2?40:0;b+=`<path d="M${x},0V320" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".5"/>`;
      for(let y=-80+o;y<320;y+=80){b+=`<rect x="${x+6}" y="${y}" width="38" height="34" opacity=".5"/>`;for(let k=0;k<3;k++)b+=`<rect x="${x+6}" y="${y+42+k*11}" width="38" height="4.5" opacity=".85"/>`;
        if(st%3===0)b+=`<path d="M${x+25},${y+5}L${x+38},${y+17}L${x+25},${y+29}L${x+12},${y+17}Z" fill="none" stroke="currentColor" stroke-width="2.4"/>`;}}
    return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="currentColor">${b}</g></svg>`;}
  if(p==='p-mudcloth'){/* Bamana mud cloth: bands of zigzags, dots and crosses between ruled lines, painted by hand */
    let b='';for(let row=0;row<5;row++){const y=40+row*64;b+=`<path d="M0,${y-30}H1000" stroke-width="2"/>`;
      if(row%3===0){let d=`M0,${y}`;for(let x=0;x<1000;x+=40)d+=`L${x+20},${y-16}L${x+40},${y}`;b+=`<path d="${d}" stroke-width="3.2"/>`;}
      else if(row%3===1){for(let x=20;x<1000;x+=40)b+=`<circle cx="${x}" cy="${y-6}" r="5" fill="currentColor" stroke="none"/>`;}
      else for(let x=24;x<1000;x+=48)b+=`<path d="M${x-10},${y-18}L${x+10},${y+4}M${x+10},${y-18}L${x-10},${y+4}" stroke-width="3.2"/>`;}
    return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" opacity=".85">${b}</g></svg>`;}
  if(p==='p-tulips'){/* a bulb field: rows of tulips, each row a band of its own, deeper toward the front */
    let b='';for(let row=0;row<4;row++){const y=66+row*68,o=row%2?25:0;let r='';
      for(let x=-25+o;x<1030;x+=50)r+=`<path d="M${x-7},${y-12}C${x-8},${y-5} ${x-6},${y} ${x-3},${y+2}C${x-1},${y+3} ${x+1},${y+3} ${x+3},${y+2}C${x+6},${y} ${x+8},${y-5} ${x+7},${y-12}L${x+3.5},${y-7}L${x},${y-14}L${x-3.5},${y-7}Z"/><path d="M${x},${y+3}V${y+22}" fill="none" stroke="currentColor" stroke-width="1.6"/>`;
      b+=`<g opacity="${(.45+row*.17).toFixed(2)}">${r}<path d="M0,${y+24}H1000" fill="none" stroke="currentColor" stroke-width="1"/></g>`;}
    return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="currentColor">${b}</g></svg>`;}
  if(p==='p-swell'){/* rolling swells with curling crests, the Hokusai way */
    let w='';for(let row=0;row<4;row++){const y=60+row*66,o=row%2?40:0;let d=`M${-80+o},${y}`;for(let x=-80+o;x<1080;x+=80)d+=`Q${x+20},${y-34} ${x+48},${y-22}Q${x+36},${y-14} ${x+44},${y-6}Q${x+60},${y+6} ${x+80},${y}`;w+=`<path d="${d}" opacity="${(.5+row*.15).toFixed(2)}"/>`;}
    return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">${w}</g></svg>`;}
  if(p==='p-tessera'){/* a Roman floor: small square tesserae in a meander band and a field of lozenges */
    const id='czp'+(++czSeq),q=v=>(+v).toFixed(1);let t='';for(let x=0;x<1000;x+=8)for(const y of [20,28,284,292])t+=`<rect x="${x+1}" y="${y+1}" width="6" height="6"/>`;
    let m='';for(let x=0;x<1000;x+=40)m+=`<path d="M${x},64H${x+30}V44H${x+10}V56H${x+20}M${x},256H${x+30}V276H${x+10}V264H${x+20}"/>`;
    return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M18,4L32,18L18,32L4,18Z" fill="none" stroke="currentColor" stroke-width="1"/><rect x="16" y="16" width="4" height="4" fill="currentColor" fill-opacity=".5"/></pattern></defs>
      <rect x="0" y="80" width="1000" height="160" fill="url(#${id})" opacity=".75"/><g fill="currentColor" fill-opacity=".45">${t}</g><g fill="none" stroke="currentColor" stroke-width="2">${m}</g></svg>`;}
  if(p!=='p-firsted'&&p!=='p-moire')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${p==='p-firsted'?shopEngraving(['currentColor','currentColor','currentColor'],seed,''):shopMoire(seed)}</g></svg>`;
})(czPatSVG);
/* engraved security paper: a fine ground of lines, a rosette, wave bands and a line of microtext, each in one of the inks */
function shopEngraving(inks,seed,text){
  const q=v=>(+v).toFixed(1),r=rng(seed||7);let o=`<g stroke="${inks[0]}" stroke-width=".55" opacity=".55">`;
  for(let y=6;y<320;y+=5.5)o+=`<path d="M0,${q(y)}H1000"/>`;
  o+=`</g><g stroke="${inks[1]}" stroke-width=".7">`;
  const cx=830,cy=160,k=5+Math.floor(r()*3);
  for(let j=0;j<18;j++){const R=58+j*5.6,pts=[];for(let i=0;i<=120;i++){const a=i*Math.PI/60,rr=R+9*Math.sin(k*a+j*.35);pts.push(q(cx+rr*Math.cos(a))+','+q(cy+rr*Math.sin(a)*.86));}o+=`<path d="M${pts.join('L')}"/>`;}
  o+=`</g><g stroke="${inks[2]}" stroke-width=".6" opacity=".8">`;
  for(let b=0;b<2;b++)for(let j=0;j<7;j++){const y0=(b?262:48)+j*3.4,pts=[];for(let x=0;x<=1000;x+=10)pts.push(q(x)+','+q(y0+7*Math.sin(x/38+j*.5+b*2)));o+=`<path d="M${pts.join('L')}"/>`;}
  o+='</g>';
  if(text)o+=`<text x="1000" y="310" text-anchor="end" font-family="'IBM Plex Mono',monospace" font-size="6.4" letter-spacing="1.2" fill="${inks[1]}" stroke="none" opacity=".75">${esc(text.repeat(Math.ceil(170/text.length)).slice(0,170))}</text>`;
  return o;
}
function shopMoire(seed){
  const q=v=>(+v).toFixed(1);let o='';
  for(let j=0;j<60;j++){const pts=[];for(let x=0;x<=1000;x+=20)pts.push(q(x)+','+q(j*6+9*Math.sin(x/90+j*.22)+5*Math.sin(x/37)));o+=`<path d="M${pts.join('L')}" stroke-width=".7"/>`;}
  for(let j=0;j<60;j++){const pts=[];for(let x=0;x<=1000;x+=20)pts.push(q(x)+','+q(j*6+3+9*Math.sin(x/84+j*.2+1.7)));o+=`<path d="M${pts.join('L')}" stroke-width=".5" opacity=".7"/>`;}
  return o;
}
/* the First Edition banner prints in the nation's own inks, from its flag */
idPattern=(f=>function(n){
  if(cz(n).p!=='p-firsted')return f.apply(this,arguments);
  const fc=idFlagCols(n),ink=i=>fc.length?fc[i%fc.length]:'var(--guill)',inks=[ink(0),ink(1),ink(2)];
  return `<svg class="czp shop-fe" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none">${shopEngraving(inks,idSeed(n),'FIRST EDITION · '+String(n.name||'').toUpperCase()+' · ')}</g></svg>`+idPrint(n,true);
})(idPattern);
CZ_FR['f-engraver']=[18,18,264];CZ_FR['f-ribbon']=[16,16,268];CZ_FR['f-marquetry']=[18,18,264];
czFrameArt=(f=>function(fr,H,id){
  const q=v=>(+v).toFixed(2);
  if(fr==='f-engraver'){let h='';for(let x=2;x<298;x+=2.6)h+=`<path d="M${q(x)},2L${q(x+5)},14M${q(x)},${q(H-14)}L${q(x+5)},${q(H-2)}"/>`;for(let y=14;y<H-14;y+=2.6)h+=`<path d="M2,${q(y)}L14,${q(y+5)}M286,${q(y)}L298,${q(y+5)}"/>`;
    const ros=(cx,cy)=>{let s='';for(let i=0;i<12;i++)s+=`<ellipse cx="${q(cx)}" cy="${q(cy)}" rx="7.5" ry="2.6" transform="rotate(${i*15} ${q(cx)} ${q(cy)})"/>`;return s;};
    return [`<rect width="300" height="${H}" fill="#f4ecd8"/><g stroke="#3b3326" stroke-width=".55" stroke-opacity=".8">${h}</g><rect x="1" y="1" width="298" height="${q(H-2)}" fill="none" stroke="#2b2418" stroke-width="1.6"/><rect x="15.5" y="15.5" width="269" height="${q(H-31)}" fill="none" stroke="#2b2418" stroke-width="1.1"/><rect x="17.5" y="17.5" width="265" height="${q(H-35)}" fill="none" stroke="#a37c2c" stroke-width=".8"/>`,
      `<g fill="none" stroke="#8e6a22" stroke-width=".7">${ros(9,9)+ros(291,9)+ros(9,H-9)+ros(291,H-9)}</g>`];}
  if(fr==='f-marquetry'){let inl='';czPerim(9,9,282,H-18,Math.round((282+H-18)*2/8)).forEach(([x,y],i)=>{inl+=`<path d="M${q(x)},${q(y-3.4)}L${q(x+3.4)},${q(y)}L${q(x)},${q(y+3.4)}L${q(x-3.4)},${q(y)}Z" fill="${i%2?'#4a2a12':'#ecd3a3'}"/>`;});
    return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5328"/><stop offset=".5" stop-color="#a86d3a"/><stop offset="1" stop-color="#7a4520"/></linearGradient></defs><rect width="300" height="${H}" fill="url(#${id})"/><g stroke="#5c3416" stroke-opacity=".3" stroke-width=".5" fill="none">${[3.5,5.5,12.5,14.5].map(i=>`<rect x="${i}" y="${i}" width="${q(300-2*i)}" height="${q(H-2*i)}"/>`).join('')}</g>`+inl+
      `<rect x="1" y="1" width="298" height="${q(H-2)}" fill="none" stroke="#3d220d" stroke-width="1.4"/><rect x="17" y="17" width="266" height="${q(H-34)}" fill="none" stroke="#ecd3a3" stroke-width=".9"/>`,''];}
  if(fr==='f-ribbon')return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d2238"/><stop offset=".5" stop-color="#a8344f"/><stop offset="1" stop-color="#6a1b2f"/></linearGradient></defs><rect width="300" height="${H}" fill="url(#${id})"/>`+
    `<rect x="4.5" y="4.5" width="291" height="${q(H-9)}" fill="none" stroke="#f3d9a0" stroke-width="1" stroke-dasharray="3 2"/><rect x="12.5" y="12.5" width="275" height="${q(H-25)}" fill="none" stroke="#f3d9a0" stroke-opacity=".7" stroke-width=".8"/>`,
    `<path d="M150,${q(H-6)}l-14,10l2,-12zM150,${q(H-6)}l14,10l-2,-12z" fill="#f3d9a0"/><circle cx="150" cy="${q(H-6)}" r="5" fill="#a8344f" stroke="#f3d9a0" stroke-width="1.2"/>`];
  return f.apply(this,arguments);
})(czFrameArt);
const AF_DJ='M48,46V30H51V23L53,18L55,23V30H58V24L60,19L62,24V30H64V20L67,14L70,20V30H72V24L74,19L76,24V46Z';
const SHOP_PIN={'pn-djenne':'<path d="M48,46V30H51V23L53,18L55,23V30H58V24L60,19L62,24V30H64V20L67,14L70,20V30H72V24L74,19L76,24V46Z" fill="#c98a4b" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="M51,27H49.4M55,27H56.6M64,25H62.4M70,25H71.6M72,35H77.6M48,36H46.4M64,36H62.4" stroke="currentColor" stroke-width=".9" fill="none"/><path d="M59,46V39Q61,36.6 63,39V46Z" fill="#5a3418" stroke="currentColor" stroke-width=".7"/>',
  'pn-windrose':'<g transform="translate(62 25)"><path d="M5.3,-5.3L2,0L5.3,5.3L0,2L-5.3,5.3L-2,0L-5.3,-5.3L0,-2Z" fill="#c9b48a" stroke="currentColor" stroke-width=".7" stroke-linejoin="round"/><path d="M0,-13L2.6,-2.6L13,0L2.6,2.6L0,13L-2.6,2.6L-13,0L-2.6,-2.6Z" fill="#f4efe4" stroke="currentColor" stroke-width=".9" stroke-linejoin="round"/><path d="M13,0L2.6,2.6L0,0ZM0,13L-2.6,2.6L0,0ZM-13,0L-2.6,-2.6L0,0Z" fill="#2b4c7e"/><path d="M0,-13L2.6,-2.6L0,0Z" fill="#b3302a"/><circle r="1.4" fill="currentColor"/></g>',
  'pn-auction':'<path d="M50,46V26C50,22 53,22 54,19C55,15 58,15 58,12H62C62,15 65,15 66,19C67,22 70,22 70,26V46Z" fill="#a8452f" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="M54,30H58V35H54ZM62,30H66V35H62ZM58,46V39H62V46ZM58.6,19H61.4V23H58.6Z" fill="#f4efe4" stroke="currentColor" stroke-width=".7"/><path d="M76,46V35M76,42Q72,40 71,36" fill="none" stroke="#3f7d3a" stroke-width="1.3" stroke-linecap="round"/><path d="M72.5,28C72,33 73.6,35.6 76,35.8C78.4,35.6 80,33 79.5,28L77.8,30.4L76,26.6L74.2,30.4Z" fill="#c8283c" stroke="currentColor" stroke-width=".7" stroke-linejoin="round"/>',
  'pn-bullion':'<path d="M50,46L52,39H62L64,46Z" fill="#e3b341" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M64,46L66,39H76L78,46Z" fill="#e3b341" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M57,39L59,32H69L71,39Z" fill="#f0c95a" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M53.5,40.6H60.5M67.5,40.6H74.5M60.5,33.6H67.5" stroke="#fff4c2" stroke-width="1"/>',
  'pn-light':'<path d="M52,46L55,22H63L66,46Z" fill="#f4efe4" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="M53.6,34H64.4M54.4,28H63.6" stroke="#b3122a" stroke-width="2.6"/><path d="M54,22V16H64V22Z" fill="#ffd76a" stroke="currentColor" stroke-width="1"/><path d="M53,16L59,11L65,16Z" fill="currentColor"/><path d="M64,18L80,12V24Z" fill="#ffd76a" opacity=".55"/>',
  'pn-tag':'<path d="M45,46V24" stroke="currentColor" stroke-width="1.4" fill="none"/><path d="M45,24Q52,14 58,16" stroke="currentColor" stroke-width="1" fill="none"/><path d="M58,12L72,12L76,20L72,28L58,28Z" fill="#0b0b0b" stroke="#c9a54a" stroke-width="1.2" stroke-linejoin="round"/><circle cx="61" cy="20" r="1.6" fill="#c9a54a"/><text x="68" y="22.4" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="5.6" font-weight="700" fill="#ecd48c">%</text>',
  'pn-forum':'<path d="M44,20L58,12L72,20Z" fill="#efe6d2" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="M46,22H70M48,24V40M54,24V40M62,24V40M68,24V40M44,42H72M42,46H74" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/>',
  'pn-founder':'<circle cx="57" cy="20" r="9" fill="#c9a24a" stroke="currentColor" stroke-width="1.1"/><path d="M57,13.6l1.8,4.2 4.5.3-3.5,2.9 1.1,4.4-3.9-2.5-3.9,2.5 1.1-4.4-3.5-2.9 4.5-.3z" fill="#fff4d1"/><path d="M45,46V20H48" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
  'pn-quill':'<path d="M45,46C47,36 52,24 66,12C64,24 58,34 47,42Z" fill="#f2efe6" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="M45,46L60,20" stroke="currentColor" stroke-width=".9"/>',
  'pn-inkwell':'<path d="M49,44V36Q49,32 53,32H61Q65,32 65,36V44Z" fill="#2b2f45" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><rect x="54" y="28" width="6" height="4" rx="1" fill="#2b2f45" stroke="currentColor" stroke-width="1"/><path d="M57,29C59,21 63,15 70,9C69,16 65,23 59,28Z" fill="#f2efe6" stroke="currentColor" stroke-width=".9" stroke-linejoin="round"/>'};
pnSVG=(f=>function(id){const h=f.apply(this,arguments);return SHOP_PIN[id]?h.replace('</svg>',()=>SHOP_PIN[id]+'</svg>'):h;})(pnSVG);
/* on the map: the medallion or the quill beside the capital, clear of the name label (as the pennant does) */
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];g.lineCap='round';g.lineJoin='round';
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-founder'&&pin!=='pn-quill'&&pin!=='pn-inkwell'&&pin!=='pn-forum'&&pin!=='pn-tag'&&pin!=='pn-light'&&pin!=='pn-bullion'&&pin!=='pn-auction'&&pin!=='pn-windrose'&&pin!=='pn-djenne')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    /* drawn with light and shade once the Shop's art is here (pkPin, 2026-12-22-pack-pieces.js); the plain drawings below until then */
    const im=pkPin(pin,M.col);if(im){const k=.68*u;g.drawImage(im,bx-5*k,by-43*k,44*k,44*k);return;}
    if(pin==='pn-djenne'){/* the African Kingdoms Pack's mosque of mud brick: the Shop's drawing, scaled to the marker's room */
      const k=0.56*u;g.save();g.translate(bx-48*k,by-46*k);g.scale(k,k);const H=new Path2D(AF_DJ);
      g.strokeStyle=M.col.sheet;g.lineWidth=4/k;g.stroke(H);g.fillStyle='#c98a4b';g.fill(H);g.strokeStyle=M.col.ink;g.lineWidth=1.1/k;g.stroke(H);
      g.fillStyle='#5a3418';g.fill(new Path2D('M59,46V39Q61,36.6 63,39V46Z'));g.restore();return;}
    if(pin==='pn-windrose'){/* the Cartographer's Pack's wind rose: the Shop's drawing, scaled to the marker's room */
      const k=0.62*u;g.save();g.translate(bx+6*u,by-8*u);g.scale(k,k);
      const minor=new Path2D('M5.3,-5.3L2,0L5.3,5.3L0,2L-5.3,5.3L-2,0L-5.3,-5.3L0,-2Z'),major=new Path2D('M0,-13L2.6,-2.6L13,0L2.6,2.6L0,13L-2.6,2.6L-13,0L-2.6,-2.6Z');
      g.strokeStyle=M.col.sheet;g.lineWidth=5/k;g.stroke(major);g.stroke(minor);g.fillStyle='#c9b48a';g.fill(minor);g.fillStyle='#f4efe4';g.fill(major);
      g.fillStyle='#2b4c7e';g.fill(new Path2D('M13,0L2.6,2.6L0,0ZM0,13L-2.6,2.6L0,0ZM-13,0L-2.6,-2.6L0,0Z'));g.fillStyle='#b3302a';g.fill(new Path2D('M0,-13L2.6,-2.6L0,0Z'));
      g.strokeStyle=M.col.ink;g.lineWidth=1.1/k;g.stroke(minor);g.stroke(major);g.beginPath();g.arc(0,0,1.5,0,2*Math.PI);g.fillStyle=M.col.ink;g.fill();g.restore();return;}
    if(pin==='pn-auction'){/* a canal house with a bell gable, and a tulip by its door */
      const x0=bx,y0=by,H=new Path2D();H.moveTo(x0-4*u,y0);H.lineTo(x0-4*u,y0-10*u);H.quadraticCurveTo(x0-4*u,y0-11.6*u,x0-2.6*u,y0-12.6*u);H.quadraticCurveTo(x0-1.4*u,y0-14*u,x0-1.4*u,y0-16.5*u);
      H.lineTo(x0+1.4*u,y0-16.5*u);H.quadraticCurveTo(x0+1.4*u,y0-14*u,x0+2.6*u,y0-12.6*u);H.quadraticCurveTo(x0+4*u,y0-11.6*u,x0+4*u,y0-10*u);H.lineTo(x0+4*u,y0);H.closePath();
      g.strokeStyle=M.col.sheet;g.lineWidth=3.5;g.stroke(H);g.fillStyle='#a8452f';g.fill(H);g.strokeStyle=M.col.ink;g.lineWidth=1;g.stroke(H);
      g.fillStyle='#f4efe4';g.fillRect(x0-2.8*u,y0-8.6*u,1.9*u,2.2*u);g.fillRect(x0+.9*u,y0-8.6*u,1.9*u,2.2*u);g.fillRect(x0-.9*u,y0-3.6*u,1.8*u,3.6*u);
      const fx=x0+7*u,fy=y0-7*u,F=new Path2D();F.moveTo(fx-1.9*u,fy-2.6*u);F.quadraticCurveTo(fx-2.2*u,fy+.9*u,fx,fy+1*u);F.quadraticCurveTo(fx+2.2*u,fy+.9*u,fx+1.9*u,fy-2.6*u);F.lineTo(fx+.9*u,fy-1.4*u);F.lineTo(fx,fy-3.4*u);F.lineTo(fx-.9*u,fy-1.4*u);F.closePath();
      g.beginPath();g.moveTo(fx,y0);g.lineTo(fx,fy+1*u);g.strokeStyle=M.col.sheet;g.lineWidth=3;g.stroke();g.strokeStyle='#3f7d3a';g.lineWidth=1.3;g.stroke();
      g.strokeStyle=M.col.sheet;g.lineWidth=3;g.stroke(F);g.fillStyle='#c8283c';g.fill(F);g.strokeStyle=M.col.ink;g.lineWidth=.8;g.stroke(F);return;}
    if(pin==='pn-bullion'){/* three gold bars, two below and one on top */
      const bar=(x,y)=>{const P=new Path2D();P.moveTo(x-5*u,y);P.lineTo(x-3.6*u,y-4.4*u);P.lineTo(x+3.6*u,y-4.4*u);P.lineTo(x+5*u,y);P.closePath();return P;};
      const at=[[bx,by],[bx+10.6*u,by],[bx+5.3*u,by-4.6*u]],bars=at.map(([x,y])=>bar(x,y));
      g.strokeStyle=M.col.sheet;g.lineWidth=3.5;for(const P of bars)g.stroke(P);
      bars.forEach((P,k)=>{g.fillStyle=k===2?'#f0c95a':'#e3b341';g.fill(P);g.strokeStyle='#7a5a12';g.lineWidth=1;g.stroke(P);g.fillStyle='#fff4c2';g.fillRect(at[k][0]-3*u,at[k][1]-3.7*u,6*u,.8*u);});return;}
    if(pin==='pn-light'){/* a striped lighthouse with a beam of light */
      const x0=bx,y0=by,T=new Path2D();T.moveTo(x0-3*u,y0);T.lineTo(x0-1.8*u,y0-12*u);T.lineTo(x0+1.8*u,y0-12*u);T.lineTo(x0+3*u,y0);T.closePath();
      const B=new Path2D();B.moveTo(x0+1.5*u,y0-14*u);B.lineTo(x0+12*u,y0-18*u);B.lineTo(x0+12*u,y0-10*u);B.closePath();g.fillStyle='rgba(255,215,106,.55)';g.fill(B);
      g.strokeStyle=M.col.sheet;g.lineWidth=3.5;g.stroke(T);g.fillStyle='#f4efe4';g.fill(T);g.fillStyle='#b3122a';g.fillRect(x0-2.5*u,y0-4.5*u,5*u,1.8*u);g.fillRect(x0-2.1*u,y0-9*u,4.2*u,1.6*u);
      g.fillStyle='#ffd76a';g.fillRect(x0-1.6*u,y0-15*u,3.2*u,3*u);g.strokeStyle=M.col.ink;g.lineWidth=1;g.stroke(T);g.strokeRect(x0-1.6*u,y0-15*u,3.2*u,3*u);return;}
    if(pin==='pn-tag'){/* a black price tag in gold, hung from a pole beside the capital */
      const pole=new Path2D();pole.moveTo(bx,by);pole.lineTo(bx,top);g.strokeStyle=M.col.sheet;g.lineWidth=4;g.stroke(pole);g.strokeStyle=M.col.ink;g.lineWidth=1.5;g.stroke(pole);
      const t=new Path2D(),x=bx+2*u,y=top-5*u;t.moveTo(x,y);t.lineTo(x+10*u,y);t.lineTo(x+13*u,y+5*u);t.lineTo(x+10*u,y+10*u);t.lineTo(x,y+10*u);t.closePath();
      g.strokeStyle=M.col.sheet;g.lineWidth=3.5;g.stroke(t);g.fillStyle='#0b0b0b';g.fill(t);g.strokeStyle='#c9a54a';g.lineWidth=1.1;g.stroke(t);g.beginPath();g.arc(x+2.5*u,y+5*u,1.2*u,0,Math.PI*2);g.fillStyle='#c9a54a';g.fill();return;}
    if(pin==='pn-forum'){/* a little temple front: pediment, four columns, a stepped base */
      const w=14*u,x0=bx-u,y0=by,h=12*u,P=new Path2D();P.moveTo(x0,y0-h);P.lineTo(x0+w/2,y0-h-5*u);P.lineTo(x0+w,y0-h);P.closePath();P.rect(x0,y0-h,w,1.4*u);for(let k=0;k<4;k++)P.rect(x0+(1.2+k*3.6)*u,y0-h+1.6*u,1.6*u,h-3.6*u);P.rect(x0-u,y0-2*u,w+2*u,2*u);
      g.strokeStyle=M.col.sheet;g.lineWidth=3.5;g.stroke(P);g.fillStyle='#efe6d2';g.fill(P);g.strokeStyle=M.col.ink;g.lineWidth=1;g.stroke(P);return;}
    if(pin==='pn-founder'){const pole=new Path2D();pole.moveTo(bx,by);pole.lineTo(bx,top+6*u);
      g.strokeStyle=M.col.sheet;g.lineWidth=4.5;g.stroke(pole);g.strokeStyle=M.col.ink;g.lineWidth=1.7;g.stroke(pole);
      g.beginPath();g.arc(bx,top,7*u,0,Math.PI*2);g.fillStyle=M.col.sheet;g.fill();g.beginPath();g.arc(bx,top,5.6*u,0,Math.PI*2);g.fillStyle='#c9a24a';g.fill();g.strokeStyle='#5e4510';g.lineWidth=1.1;g.stroke();
      g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=(k%2?1.5:3.6)*u;g[k?'lineTo':'moveTo'](bx+r*Math.cos(a),top+r*Math.sin(a));}g.closePath();g.fillStyle='#fff4d1';g.fill();}
    else if(pin==='pn-inkwell'){const b=new Path2D(),q=new Path2D();b.moveTo(bx-u,by);b.lineTo(bx-u,by-6*u);b.quadraticCurveTo(bx-u,by-9*u,bx+2*u,by-9*u);b.lineTo(bx+9*u,by-9*u);b.quadraticCurveTo(bx+12*u,by-9*u,bx+12*u,by-6*u);b.lineTo(bx+12*u,by);b.closePath();b.rect(bx+3*u,by-12*u,5*u,3*u);
      q.moveTo(bx+5.5*u,by-11*u);q.bezierCurveTo(bx+7*u,by-17*u,bx+10*u,top-u,bx+16*u,top-6*u);q.bezierCurveTo(bx+15*u,top,bx+12*u,by-15*u,bx+7*u,by-11.5*u);q.closePath();
      g.strokeStyle=M.col.sheet;g.lineWidth=4;g.stroke(b);g.stroke(q);g.fillStyle='#2b2f45';g.fill(b);g.strokeStyle=M.col.ink;g.lineWidth=1.1;g.stroke(b);g.fillStyle='#f2efe6';g.fill(q);g.stroke(q);}
    else{const q=new Path2D();q.moveTo(bx,by);q.bezierCurveTo(bx+2*u,by-8*u,bx+6*u,top+4*u,bx+15*u,top-4*u);q.bezierCurveTo(bx+13*u,top+5*u,bx+8*u,by-8*u,bx+1.5*u,by-2*u);q.closePath();
      g.strokeStyle=M.col.sheet;g.lineWidth=4;g.stroke(q);g.fillStyle='#f2efe6';g.fill(q);g.strokeStyle=M.col.ink;g.lineWidth=1.1;g.stroke(q);}
  });
}});
/* Founder's Gilt: the land keeps its own colour, with a brass edge, a fine hatching and, while the map is on screen
   and motion is allowed, a slow light along the edge. Drawn from the map's current owners, so it follows the land.
   drawMap runs the layers once for each turn of the globe on screen, the nearest first: only that first turn starts
   the light's path afresh, and each later one adds its own edges to it (the path is in map units, and the light is
   drawn on every turn), so a turn without gilt land no longer wipes what the nearest one found. */
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,s=M.s,lead=M.first!==false;if(lead)M.cv._gilt=null;
  const P=typeof Path2D==='function'?(!lead&&M.cv._gilt)||new Path2D():null;let any=false;
  for(const [o,cells] of M.byO){const x=T.list[o];if(!x||x.npc||!cells.length)continue;let te='';try{te=cz(x.me&&S.nation?S.nation:x.n).te;}catch(e){}if(te!=='te-gilt')continue;any=true;
    if(!M.draft&&s*HEX_W>=7){g.save();g.beginPath();for(const i of cells)hexFill(g,i,HEX_R+0.4);g.clip();
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const i of cells){x0=Math.min(x0,MAP.cx[i]);x1=Math.max(x1,MAP.cx[i]);y0=Math.min(y0,MAP.cy[i]);y1=Math.max(y1,MAP.cy[i]);}
      x0-=HEX_R;x1+=HEX_R;y0-=HEX_R;y1+=HEX_R;const sp=HEX_R*0.42,h=y1-y0;g.beginPath();for(let xx=x0-h;xx<x1;xx+=sp){g.moveTo(xx,y1);g.lineTo(xx+h,y0);}
      g.strokeStyle='rgba(150,112,36,.42)';g.lineWidth=0.75/s;g.stroke();g.restore();}
    g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);g.strokeStyle='#6b4e12';g.lineWidth=3.6/s;g.stroke();g.strokeStyle='#d6b25c';g.lineWidth=1.7/s;g.stroke();
    if(P)edgeList(P,cells,(i,j)=>j<0||T.owner[j]!==o);}
  if(any&&P)M.cv._gilt=P;
}});
MFX_LAYERS.push({
  busy:(f,rm)=>!rm&&!!f.cv._gilt,
  draw:(f,g,t,rm)=>{const P=f.cv._gilt;if(rm||!P)return;
    g.setTransform(f.dpr*f.s,0,0,f.dpr*f.s,f.dpr*f.ox,f.dpr*f.oy);
    const x0=-f.ox/f.s,w=f.w/f.s,ph=(t/9)%1,cx=x0+(ph*1.6-.3)*w,gr=g.createLinearGradient(cx-w*.14,0,cx+w*.14,0);
    gr.addColorStop(0,'rgba(255,240,190,0)');gr.addColorStop(.5,'rgba(255,240,190,.8)');gr.addColorStop(1,'rgba(255,240,190,0)');
    g.strokeStyle=gr;g.lineWidth=1.5/f.s;g.stroke(P);}
});

/*@eager: the cleaners of n.ppx and cz.u drop a piece UNLOCKS does not know, and the first page draws the epithet, the banner and the marker*/
/* ───────── keepsakes: a hundred edicts whose every answer brings a small design (1 January 2027; docs/edict-keepsakes.md) ─────────
   The owner asked for 100 existing edicts to "also give a small customization reward depending on the answer". Each of the
   hundred is an ordinary random edict of three answers that any nation can draw, and each answer brings a piece of its own:
   an epithet, a decree stamp, a banner pattern or a marker over the capital. Looks and nothing else. An edict comes back
   after thirty days, so the other two can be had later.
   KS_ROWS: one line per edict, its id and then its three answers in the order of the edict's own:
     t:the Freely Topped                    an epithet
     s:r1:Topping tax/paid in full          a stamp: its ink and its shape (.ks-r, .ks-1 in the styles), its two lines (; where the name has a comma between them)
     p:pizza:Pizza slices                   a banner pattern of one of the drawings (KS_ART)
     n:pizza:#b5402a:Pizza sign             a marker: the drawing, white on a round sign of that colour
   A piece's id is its kind, the number of its line and the letter of its answer (t-k2b), so it stays short in the record.
   NEVER move, remove or insert a line: what nations hold hangs on its number. New edicts go at the end.
   The answer grants it by the option effect ul, kept in n.ppx, like every design that comes with an edict (0530). */
const KS_ROWS=`pizza|t:the Correctly Topped|p:pizza:Pizza slices|s:r1:Topping tax/paid in full
hats|p:tricorne:Tricornes|t:the Bareheaded|s:b2:One size/fits the nation
spreadsheet|t:the Eternally Balanced|s:k1:Audited;hymns and all|p:ledger:Ledger pages
crop-circles|s:g4:Mind the wheat;thank you|t:the Politely Beamed|p:circles:Crop circles
marrow-doping|s:g1:All natural;sample provided|t:the Enhanced|n:marrow:#4d7a33:Giant marrow
parrot-witness|s:v3:Witnessed/by a parrot|t:the Parrot-Proof|n:parrot:#2f7d5b:Parrot on watch
compulsory-smile|s:o4:Smile measured/with a protractor|t:the Smiling, Unprompted|t:the Officially Grumpy
one-name-town|s:k2:No. 2,904;formerly a name|t:the Once Renamed|t:the Pembertonian
balloon-commute|p:balloon:Balloons at dawn|t:the Grounded|n:balloon:#c0562f:State balloon
duel-parking|t:of the Blunted Rapier|n:parking:#2f6fb0:Shared parking space|s:g1:Settled/on the pitch
moon-deed|s:b1:Deed stamped;lunar district|t:the Earthbound|n:moonflag:#3a4a78:Flag on the Moon
mascot-marshal|p:paw:The Marshal’s paws|t:the Potato-Peeling|s:n4:With full honours;good boy
gravity-hill|t:the Deep-Dug|t:the Uphill-Rolling|s:t3:Under study;mind the marbles
horoscope-treasury|p:star:Star signs|t:the Sophisticatedly Wrong|s:k2:Statistically/likely
odd-lucky-socks|p:sock:Lucky socks|t:the Freshly Laundered|n:sock:#8a3f6b:Sock in a case
odd-runway-heron|s:b4:Cleared/by the heron|n:windsock:#c8641e:Second windsock|p:heron:Herons
odd-crow-trade|s:n2:Received/812 bottle caps|t:the Netted|p:cap:Bottle caps
odd-partisan-goose|t:the Goose-Free|n:goose:#5d6b7a:Opposition goose|s:r3:Shin guards/issued
odd-singing-bridge|t:the Unhummed|p:note:Bridge in D minor|s:t2:Fins on;weekdays only
odd-carousel-suitcase|s:n1:Baggage reclaimed;eventually|p:suitcase:Suitcases|t:of the Fourth Carousel
odd-snow-dish|s:r2:Do not eat/the snow|n:tin:#4b7fa8:Tin of summer snow|t:the Better-Seasoned
odd-compass-north|t:the Correctly Pointed|s:b3:North/is roughly that way|n:shed:#6a5a3c:Shed at sea
odd-autopen|s:k4:Signed by hand;with a wobble|s:b2:Autopen;yours sincerely|t:the Hand-Signed
odd-roundabout-prize|n:shrub:#4b7a3a:Sensible shrub|t:of the Viewing Platform|p:roundabout:Roundabouts
odd-traffic-cones|t:the Briefly Coneless|p:cone:Spiral of cones|n:cone:#d9651a:Traffic cone
odd-mace-leek|n:leek:#3f7d45:Ceremonial leek|s:v1:Adjourned/pending the mace|t:the Spare-Maced
odd-parliament-cheese|s:g2:Debt paid;cheese eaten|n:cheese:#b88a1e:Cheese under glass|t:the Nearly Solvent
odd-paper-plane|t:the Unforgiven|s:b4:Flight Paper One/cleared|p:plane:Paper aeroplanes
odd-national-scent|s:o4:Smells/of home|t:the Distinctly Scented|t:the Unscented
odd-pigeon-post|s:b1:By pigeon;first class|t:of the Decorated Pigeon|n:pigeon:#6c7fa0:Pigeon with a postcard
odd-backwards-clock|t:the Clockwise|p:clock:Backwards clocks|s:v2:Ends/where it began
odd-fog|t:the Squinting|p:fog:Murkley fog|s:k4:Motion carried;we keep the fog
odd-monolith-parking|s:g2:Residents only/and monoliths|t:the Hangared|n:monolith:#4a4f57:Monolith with a ticket
odd-missing-thursday|s:r1:Thursday/restored|t:the Thursdayless|s:t3:Unofficially/Thursday
siesta|s:o4:Back at four;do not knock|t:the Wide Awake|p:zzz:Forty winks
office-cake|s:g3:Fruit platter;untouched|p:cake:Birthday cake|t:the Quietly Disappointed
n03-deckchair|n:deckchair:#b0443a:Flagship deckchair|p:bearing:Ball bearings|t:the Unexpectedly Folded
lamplighters|n:ladder:#8a6a1f:Lamplighter’s ladder|s:k2:Sensibly lit/and efficient|t:of the Eight Hundred Ladders
trd-tractor|s:n1:Clause forty-one;mud|t:the Tow-Hooked|p:tractor:Sports tractors
trd-herring-toll|t:the Herring-Free|p:herring:Herrings|s:b2:One barrel/every Friday
mouse-jigglers|s:k1:On file;toilet breaks|t:the Unblinking|p:boat:Looking at boats
hot-desk|t:the Partitioned|n:egg:#7a5a8c:Felt egg|s:r3:Desk taken/since 4 a.m.
typo-holiday|s:r2:Typo/corrected|t:the Happily Mistaken|s:b3:Closed Tuesday/and Sunday
umbrella|s:g4:Fair price;rain or shine|t:the Rain-Priced|p:umbrella:State umbrellas
left-handed|s:b3:Smudged/with pride|t:the Right-Handed|t:the Ambidextrous
flag-loaf|s:r1:The flag is/not a sandwich|p:toast:Patriot toast|t:the Patriotically Fed
spk-speakers-corner|t:the Patiently Listening|s:k2:Next speaker/at eleven|n:drain:#56606b:Inspector’s drain
police-mascot|n:helmet:#2c4470:Tiny police helmet|t:of the Retired Mascot|s:b4:Plush;under licence
spelling-reform|s:g3:Aproovd/by cownsil|t:the Doubly Subjunctive|p:face:Tiny faces
pathfinders|n:mountain:#3f6f6a:Mountain badge|p:teapot:Tea cosies|t:the Well-Knotted
mh-tango-prescription|s:r4:Tango/twice daily|n:kettle:#a8502f:Working kettle|t:the Strictly Medicated
mh-school-dog|n:bone:#9a6a35:Staff bone|s:n3:Seen/on Wednesdays|t:the Resilient
sports-day|p:eggspoon:Egg and spoon|t:the Equally Valued|t:of the Sack Race
doctor-scrawl|s:t2:Delivered/by text|t:the Neatly Looped|n:pump:#b5402a:Bicycle pump
impossible-exam|s:g1:Full marks;no answer|p:bus:Buses, uncounted|t:the Half as Tired
library|t:the Fully Read|n:cup:#7a4a2a:Coffee and no books|s:v4:Shhh;thank you
folk-dance|t:the Compulsorily Hopping|s:o3:Remixed;hop hop hop|n:boot:#6e4a2c:Dancing boot
thunder-drum|n:drum:#a63a2e:Drum on loan|s:n1:Drum tax/paid|t:the Light-Fingered
dish-festival|p:pan:Enormous pans|t:the Laboratory-Grown|s:o4:Free seconds/on Sundays
dictionary-slang|t:the Skrimbo|s:k1:Word approved/after 18 months|s:v3:You know/what it means
brutalist-carpark|s:k2:Admired/by guided tour|n:pillar:#6d7278:Concrete pillar|t:the Echoing
morning-stretch|s:t4:Toes touched;08:00|t:the Still Abed|n:umbrella:#39597d:Umbrella at arms
her-script|p:rune:Old letters|s:n2:Passed/in runes|t:the Plainly Lettered
dark-sky|p:milky:The Milky Way|t:the Brightly Lit|s:k4:Lights out;every other one
no-mow|p:flower:Wild verges|s:g2:Lawn measured/to the blade|t:the Doormatted
allotment-queue|n:golf:#3b7a4a:Fourteenth green|t:the Luxuriously Paved|p:bean:Runner beans
garden-hens|p:hen:Three free hens|s:r4:Do not crow/before seven|t:the Hen-Free
blk-goats|n:goat:#6a6f58:Goat with opinions|s:k3:Released/without charge|p:strawberry:Rooftop strawberries
wld-owl-cafe|t:the Unmoving|n:owl:#6b5138:Napping owl|s:n4:Booked/six weeks ahead
wld-tortoise-heirs|s:n1:Bequeathed/to a tortoise|t:the Outlived|p:tortoise:Tortoise race
clm-river-watcher|t:the Duly Texted|n:post:#b5402a:Painted post|s:b2:Bell rung;just in case
orange-river|s:r1:Fined/one new river|t:the Hopefully Peach|p:citrus:Three flavours of orange
band-guns|n:kazoo:#a8761b:Lone kazoo|p:trumpet:Trumpets|t:of the Tuneful Guns
w2-codebreak|s:k3:Solved/over breakfast|p:yarn:Knitted code|n:bicycle:#3d6b57:Courier’s bicycle
palace-guard|t:the Improvising|n:tallhat:#8f2c2c:Tall hat|s:r2:Stood still/for six hours
swimming-colonel|s:o1:Served/twice a day|t:the Politely Suspicious|p:apple:Crate of apples
sleeper-baker|s:k1:Searched;then buttered|p:croissant:Croissants|t:the Double-Baked
triplicate|n:shed:#3f7f8c:Painted shed|s:r3:In triplicate;copy 2 of 3|t:the Almost Finished
beige-flag|t:the Beige|s:n2:Sold as/tea towels|p:bolt:Lightning bolts
secret-menu|s:g4:Declassified;soup of the day|t:the Level-Five Cleared|p:biscuit:Secret biscuits
rhyme-debate|s:v4:Passed in rhyme;and nearly on time|t:the Prosaic|t:the Well-Versed
cor-gnome-contract|s:t1:Three stars;would tender again|t:the Potholed|n:gnome:#b23a34:Roadside gnome
cor-head-of-fountains|s:r2:Failed twice;please resit|n:fountain:#2f7f9a:First fountain|t:the Well-Related
soc-clerk-star|s:k4:No comment;Window Four|t:the Unfilmed|t:the Deadpan
emg-cats-trees|t:the Tuna-Bearing|n:cat:#55504a:Cat up a tree|s:g1:Retrieved/from a tree
street-lights|t:the Visible from Abroad|t:the Starlit|s:b3:Walking style/noted
bridge-nowhere|t:the Slightly Better Connected|s:g4:Whistle blown;medal to follow|n:bridge:#7a5b3a:Bridge to nowhere
pothole-ducks|t:the Smoothly Surfaced|s:o2:Adopted;one pothole|p:duck:Kingsway ducks
church-bells|t:the Louder out of Spite|s:n4:Not before/nine o’clock|p:phonebell:Chimes by phone
etiquette-code|s:v1:Elbows off/the table|t:of the Lawless Tram|p:queue:Orderly queue
purple-light|n:light:#6b3fa0:Purple light|t:the Strictly Tricoloured|s:v3:Eye contact/made
catapult-post|s:r3:Incoming/airmail|p:pudding:Christmas puddings|t:the Faintly Buzzing
weather-knee|t:the Barely Certain|s:b4:It aches;rain likely|p:rain:Booked rain
sci-comet|p:comet:Drainpipe comets|s:g3:Telescope/works again|t:the Comet-Named
sci-pi-bill|t:the Irrational|s:o2:Exactly three;near enough|p:pie:Slices of pie
sci-metre-bar|s:t1:Measured/by laser|t:the Slightly Shorter|n:ruler:#4f5f7a:Guarded metre
sci-eclipse|p:eclipse:Eclipses|s:k2:Darkness levy/paid|t:the Sun-Commanding
sci-seed-vault|n:turnip:#8c4a86:Bellwether turnip|p:packet:Seed packets|t:the Royalty-Paying
sci-dinosaur|s:n3:Can wait/two more years|p:footprint:Dinosaur footprints|t:of the Eleven Pieces
vg-lost-cassette|n:cassette:#3b4f5c:Tape in the vault|t:the Once Playable|s:g4:High score;a pensioner`;
/* the drawings, each one line in a square of 24, flat and simple: a path of its own, with two words more than a path has:
   Ox,y,r a circle, Sx,y,R,r,n a star of n points */
const KS_ART={pizza:'M3,6Q12,1.500 21,6L12,22ZM4.600,9.200Q12,5.400 19.400,9.200O10,12,1.300O14,12.800,1.200O12,17,1',tricorne:'M7.500,9.700C7.500,3.800 16.500,3.800 16.500,9.700M1.500,7C5,9.500 8,10 12,10C16,10 19,9.500 22.500,7C21.500,13 17,16.500 12,19C7,16.500 2.500,13 1.500,7ZO8,12.700,1.200',
  ledger:'M4,3H20V21H4ZM4,8H20M4,12.500H20M4,17H20M10,3V21',circles:'O12,12,3.500O12,12,7O12,3.300,1.800O12,20.700,1.800O3.300,12,1.800O20.700,12,1.800',
  marrow:'M4,17C2,13 6,11 10,9C14,7 17,4 20,7C23,11 18,17 13,19C9,20.500 6,20.500 4,17ZM20,7L21.500,3.500M7,16C11,15 16,12 18,8',parrot:'M9,20V13C7,9 9,4 13,4C16.500,4 18,7 17,9L15,10C16,14 13,17 9,20ZM17,6.500Q20,7 18.500,10.500L16.500,9.300M3,20H21M9,13C11,13 12.500,12 12.500,10O13.800,7,.5',
  balloon:'M12,2C6.500,2 4,6 4,9C4,13 8,15 9.500,17H14.500C16,15 20,13 20,9C20,6 17.500,2 12,2ZM12,2C9,6 9,13 10.500,17M12,2C15,6 15,13 13.500,17M10,19.500H14V22.500H10ZM9.500,17L10,19.500M14.500,17L14,19.500',parking:'M4,2.500H20V18.500H4ZM9.500,15.500V6H13A3,3 0 0 1 13,12H9.500M12,18.500V22.500',
  moonflag:'M2,20Q12,12.500 22,20M12,16.200V4M12,4L19,6.500L12,9O6.500,19.500,1O17,19.700,1.300',paw:'M12,12C8.500,12 6.500,15.500 7,18C7.500,20.500 10,19.500 12,19.500C14,19.500 16.500,20.500 17,18C17.500,15.500 15.500,12 12,12ZO5,11,1.700O9.200,6.500,1.900O14.800,6.500,1.900O19,11,1.700',
  star:'S12,12.500,10,4.200,5',sock:'M8,2.500H15V12L18.500,16C20.500,19 17.500,22 14.500,20.500L7.500,15.500C7,14 8,12 8,10ZM8,6H15M15,12C13,12.500 12,14 12.500,16',windsock:'M5,22V3M5,4L19,7.500V11.500L5,14M10,5.200V13.100M14.500,6.400V12.300',
  heron:'M10.500,21.500V15.600M13,21.500V15.400M4,18.500L7.500,14.500C8,11.500 12,12 13,9C13.500,6.500 11.500,6.500 12,4.500C12.500,2.500 15,2.500 15.500,4L21,5.500L15.500,6C16.500,10 17,15 12,15.500C9,15.800 6.500,17 4,18.500',cap:'S12,12,10,8.300,16O12,12,5.500',
  goose:'M4,19H16C20,18 20.500,13 16,13C13,13 12,14 11,12C10,9 12,7 10,4.500C8,2.500 5.500,4 6,6L3,7.500L6.500,8C8,11 3,14 4,19ZM9,19V22M13,19V22',note:'M9,18V5L19,3V16O6.500,18,2.500O16.500,16,2.500M9,9L19,7',suitcase:'M3,8H21V20H3ZM9,8V5H15V8M7,8V20M17,8V20',
  tin:'M5,6V18C5,20.500 19,20.500 19,18V6M5,6C5,3.500 19,3.500 19,6C19,8.500 5,8.500 5,6M5,10.500C5,13 19,13 19,10.500M5,15C5,17.500 19,17.500 19,15',shed:'M3,11L12,4L21,11M5,9.600V21H19V9.600M9.500,21V14H14.500V21',shrub:'M12,21V15M7,15C3,15 3,10 6.500,9.500C6,5 11,3 13.500,6C17,4.500 20,7.500 18.500,10.500C21.500,12 20,15.500 17,15ZM8,21H16',
  roundabout:'O12,12,3.200M4,12A8,8 0 0 1 16,5M20,12A8,8 0 0 1 8,19M13.500,2.300L16.500,5.200L13,7.500M10.500,21.700L7.500,18.800L11,16.500',cone:'M10.500,3H13.500L18,19H6ZM3,19H21V21.500H3ZM8.900,9H15.100M7.400,14.300H16.600',leek:'M10,21C9,14 10,12 10.500,9L6,3M13,21C14.500,14 13.500,12 13,9L18,2.500M11.800,9V2M10,21Q11.500,22.500 13,21M10.300,16H13.400',
  cheese:'M2.500,20H21.500M4.500,20V13A7.500,8 0 0 1 19.500,13V20M12,5V3.500O12,2.500,1M8,20V16L15,13L16.500,16V20M8,16H16.500',plane:'M2,11L22,3L14,21L10.500,13.500ZM10.500,13.500L22,3',pigeon:'M3,10L6.500,8.500C7.500,6 11,6 12,8.500C14,12 18,11 22,9C21,14 17,18 12,18C8,18 6,15 6.500,11.500ZM11,18V21M14,17.500V21O8.900,9,.5',
  clock:'O12,12,9.500M12,6V12L7.500,14.500M12,2.500V4M12,20V21.500M2.500,12H4M20,12H21.500',fog:'M3,7Q7.500,4 12,7T21,7M3,12Q7.500,9 12,12T21,12M3,17Q7.500,14 12,17T21,17',monolith:'M8,21V3H16V21M4,21H20M10,10H14V14.500H10ZM10.800,12.200H13.200',zzz:'M3,13H9L3,20H9M11,7H16L11,13H16M17,2.500H21.500L17,7.500H21.500',
  cake:'M3,13L17,7C20,8 21,10 21,13V20H3ZM3,13H21M3,16.500H21M14,8.200V5O14,3.600,1',deckchair:'M7.500,2.500H16.500L19,16.500H5ZM10.500,2.500L9.800,16.500M13.500,2.500L14.200,16.500M5,16.500L4,22M19,16.500L20,22M4.500,19.500H19.500',bearing:'O12,12,9.800O12,12,3.800O12,5.200,1.500O12,18.800,1.500O5.200,12,1.500O18.800,12,1.500O16.800,7.200,1.500O7.200,7.200,1.500O16.800,16.800,1.500O7.200,16.800,1.500',
  ladder:'M4,22L8,8M9.500,22L12.500,8M5,18.500H10.200M6.100,14.700H11M7.100,11H11.800M18.500,22V9.500M16,9.500H21L20,4H17ZM16.500,2.300H20.500',tractor:'O7.500,16,5O7.500,16,1.400O18.500,18,3M12.500,16.500H15.700M6,11V4.500H13V11.500H20V15M17,11.500V7',herring:'M2,12C6,6 13,6 17,12C13,18 6,18 2,12ZM17,12L22,7.500V16.500ZM9,8C11,10.500 11,13.500 9,16O5.700,11,.5',
  boat:'M3,17H21L18,21H6ZM12,17V3M12,4L20,14H12M10,7L4.500,14H10Z',egg:'M12,2.500C7.500,2.500 5,9.500 5,14A7,7 0 0 0 19,14C19,9.500 16.500,2.500 12,2.500ZM9.500,20.300V15A2.500,2.500 0 0 1 14.500,15V20.300',umbrella:'M2,13A10,10 0 0 1 22,13Q19.500,11 17,13Q14.500,11 12,13Q9.500,11 7,13Q4.500,11 2,13ZM12,13V19A2.200,2.200 0 0 0 16.400,19M12,3V1.500',
  toast:'M5,10C2,8 4,3.500 8,3.500H16C20,3.500 22,8 19,10V20.500H5ZM9,8.500V17M12,8.500V17M15,8.500V17',drain:'O12,12,9.800M6,8.500H18M4.800,12H19.200M6,15.500H18M12,6V18',helmet:'M5,16C5,8 8,4 12,4C16,4 19,8 19,16M3,17.500Q12,22 21,17.500L19,15.500Q12,19 5,15.500ZM12,4V2.300O12,10.800,2.200',
  face:'O12,12,9.500O8.500,10,.7O15.500,10,.7M7.500,14.500Q12,19 16.500,14.500',mountain:'M2,20L9,6L13,13.500L16,9L22,20ZM6.500,11L9,12.800L11.500,10.700',teapot:'M6,19C3.500,13 6,8 12,8C18,8 20.500,13 18,19ZM18.700,12C23,11 22.500,16.500 18.900,16.500M5.300,13L2,9.500M12,8V6.300O12,5,1.200M7,12.500L9,14.500L11,12.500L13,14.500L15,12.500L17,14.500',
  kettle:'M6,20.500C3,13 7,8.500 12,8.500C17,8.500 21,13 18,20.500ZM7,10.500C7,2 17,2 17,10.500M5,14.500L1.800,11M10.300,8.600Q12,6.300 13.700,8.600',bone:'M7.500,14.500L14.500,7.500C13.500,5 16,2.500 18,4.500C18.500,5 18.800,5.300 19.500,6C21.500,8 19,10.500 16.500,9.500L9.500,16.500C10.500,19 8,21.500 6,19.500C5.300,18.800 5.200,18.500 4.500,18C2.500,16 5,13.500 7.500,14.500Z',
  eggspoon:'M13.500,13L21.500,5M13.500,13C15.500,15.500 13,19.500 8.500,20.500C4,21 2.500,17.500 4,14.500C5.500,12 10.500,10.500 13.500,13ZM5,13.200C4.500,7 10,4 12.200,12.200',pump:'M8,3H16M12,3V9M9.500,9H14.500V20H9.500ZM7,20H17V22H7ZM14.500,18C19,18 20.500,14 20.500,8',bus:'M3,5H21V18H3ZM3,11.500H21M9,5V11.500M15,5V11.500O7.500,18.500,2O16.500,18.500,2',
  cup:'M4,9H17V15A5,5 0 0 1 12,20H9A5,5 0 0 1 4,15ZM17,10.500H19A2.500,2.500 0 0 1 19,15.500H17M8,6.500Q6.500,4.800 8,3M12.500,6.500Q11,4.800 12.500,3',boot:'M8,2.500H15V13L20.500,16V20.500H8ZM8,18H20.500M8,6H15M12,9H15M12,12H15',drum:'M4,8V17C4,20.500 20,20.500 20,17V8M4,8C4,4.500 20,4.500 20,8C20,11.500 4,11.500 4,8ZM4,16L8,10.300L12,19.300L16,10.300L20,16',
  pan:'M2,9H17V13A5,5 0 0 1 12,18H7A5,5 0 0 1 2,13ZM17,10.500H22.500M5.500,6.500Q4,4.800 5.500,3M9.500,6.500Q8,4.800 9.500,3M13.500,6.500Q12,4.800 13.500,3',pillar:'M9,19V7H15V19M7.500,19H16.500M7.500,7H16.500V5H7.500ZM3.500,22V2H20.500V22ZM9,11H15M9,15H15',rune:'M5,3V21M5,5L10.500,9.500M5,10L10.500,14.500M14,3V21M14,4L20,9L14,14',
  milky:'S7.500,7.500,5,1.500,4S17,15.500,5.800,1.700,4S17.500,4.500,2.600,.8,4S6,18.500,3,.9,4',flower:'O12,9,2O12,4.800,2.200O16,7.700,2.200O14.500,12.400,2.200O9.500,12.400,2.200O8,7.700,2.200M12,14.300V22M12,19Q8,19 7,16M12,20Q16,20 17,17',golf:'M9,20V3L18,6.500L9,10M4,21C4,18 20,18 20,21Z',
  bean:'M4,5C5,14 11,20 20,20C21,17 18,16 16,15.500C11,14 9,9 8,5C7,3 4.500,3 4,5ZO7.300,9.500,1O10.300,13.700,1O14.500,17,1',hen:'M4,9C7,11 9,11 11,9.500C12,7 13,5 15.500,5C18,5 18.500,7 18,8.500L21,10L18,10.500C18,16 14,18.500 10,18.500C6,18.500 3.500,14 4,9ZM10,18.500V22M13,18V22M14.500,5C14,3 16,3 16,4.500C17,2.800 18.500,4 17.500,5.500O15.800,7.600,.4',
  goat:'M9,9C7,7 6,4 7,2M15,9C17,7 18,4 17,2M9,9H15L16.500,12L14,19H10L7.500,12ZM7.700,11.500L3,10.500M16.300,11.500L21,10.500M11,19V22.500M13,19V22.500O10.300,12.300,.4O13.700,12.300,.4',strawberry:'M12,21C7,19 4,13 5.500,9.500C7,7.500 10,8 12,8C14,8 17,7.500 18.500,9.500C20,13 17,19 12,21ZM12,8V4M8,5L12,8L16,5O9,12,.4O15,12,.4O12,15.500,.4',
  owl:'M5,4L8,6C10.500,5 13.500,5 16,6L19,4V13C19,18 16,21 12,21C8,21 5,18 5,13ZM6.700,10.500Q8.700,12.700 10.700,10.500M13.300,10.500Q15.300,12.700 17.300,10.500M11,13L12,14.700L13,13M9,17Q12,19 15,17',tortoise:'M3,16C3,8 16,7 18,16ZM17.700,14.500C19,12 22.500,12.500 22,15C21.500,16.500 19.500,16 18,16M5.500,16V19M15,16V19M6.500,16L8.500,11.500H12.500L14.500,16',
  post:'M9,22V3H15V22M9,7H12M9,11H13M9,15H12M2,19.500Q4.500,17.500 7,19.500M17,19.500Q19.500,17.500 22,19.500',citrus:'O12,12,9.800O12,12,7.300M12,12V4.700M12,12L18.300,8.400M12,12L18.300,15.600M12,12V19.300M12,12L5.700,15.600M12,12L5.700,8.400',kazoo:'M2,14L4,11.500H17L22,13V15L17,16.500H4ZM8.500,11.500V9H13.500V11.500O11,7.400,1.500',
  trumpet:'M2,10.500V13.500M2,12H15C18,12 20,9.500 21.500,7V17C20,14.500 18,12 15,12M7,12V9M10,12V9M13,12V9M6,12C6,17 14,17 14,12',yarn:'O11,14,7M5,11Q12,9 17,17M4.300,15.500Q10,13 14,20M8,7.700Q15,9 18,14M15.800,8.800L21.500,2.500M13.300,7.300L18,1.800',bicycle:'O6,16,4O18,16,4M6,16L10,9H16L18,16M10,9L13,16L16,9M6,16H13M8.500,7H11.500M10,9V7M16,9L15.200,6.500H17.800',
  tallhat:'M6,13.500C4.500,6 7,1.500 12,1.500C17,1.500 19.500,6 18,13.500ZM8,13.500V17.500C8,20.500 10,22 12,22C14,22 16,20.500 16,17.500V13.500M10.200,16.500V17M13.800,16.500V17M10.500,19.500H13.500',apple:'M12,7C9,4.500 4,6 4,12C4,17 8,21.500 12,20C16,21.500 20,17 20,12C20,6 15,4.500 12,7ZM12,7Q12,4 14.500,2.500',
  croissant:'M3,16C2,9 7,4 12,4C17,4 22,9 21,16C20,17 18,16 17.500,14C16.500,11 15,10 12,10C9,10 7.500,11 6.500,14C6,16 4,17 3,16ZM9.300,4.600L9.800,10.300M14.700,4.600L14.200,10.300M4.800,8.500L7.800,11.800M19.200,8.500L16.200,11.800',bolt:'M13,2L5,13.500H11L9.500,22L19,9.500H12.500Z',biscuit:'S12,12,10.200,9,18O9,9,.5O15,9,.5O12,12,.5O9,15,.5O15,15,.5',
  gnome:'M12,1.500L17,10H7ZM7.500,10C7.500,14 9,18 12,19C15,18 16.500,14 16.500,10M6.500,22C6.500,18.500 8,17 9.300,16M17.500,22C17.500,18.500 16,17 14.700,16M6.500,22H17.500O12,11.800,1.100',fountain:'M3,19H21L19,22H5ZM12,19V11M12,11C12,6.500 7.500,6.500 7,12M12,11C12,6.500 16.500,6.500 17,12M12,11C12,2.500 3,3.500 3,13M12,11C12,2.500 21,3.500 21,13',
  cat:'M6,21C5,15 7,12 9,11L8,4.500L11,6.500H14L17,4.500L16.500,10C18,13 18.500,17 18,21ZM18.200,19C22.500,19 22,14 20,13O11,9,.4O14.200,9,.4',bridge:'M2,13Q12,5.500 22,13M2,16H22M2,13V16M22,13V16M7,10.200V16M12,9.300V16M17,10.200V16M8,20Q10,18.500 12,20T16,20',duck:'M3,13C7,15 9,13 10,11C9,7 11,4.500 14,4.500C17,4.500 18.500,7 17.500,9L21.500,9.500L17.500,11C20,15 17,19 12,19C7,19 3.500,17 3,13ZM9,15Q12,17 15,14.500O14.500,7.500,.4',
  phonebell:'M6,2H18V22H6ZM8.500,15H15.500M9.700,15C9.700,12 9.300,8 12,8C14.700,8 14.300,12 14.300,15M11.300,17H12.700M12,8V6.800',queue:'O5,7,2O12,7,2O19,7,2M2.700,20V14A2.300,2.300 0 0 1 7.300,14V20M9.700,20V14A2.300,2.300 0 0 1 14.300,14V20M16.700,20V14A2.300,2.300 0 0 1 21.300,14V20',light:'M8,1.500H16V20.500H8ZO12,4.500,1.500O12,9,1.500O12,13.500,1.500O12,18,1.500M12,20.500V23',
  pudding:'M3,13A9,8.500 0 0 0 21,13C20,7 16,5 12,5C8,5 4,7 3,13ZM3,13Q5.500,16.500 8,13.500Q10,16.500 12.500,13.500Q15,16.500 17,13.500Q19,15.500 21,13M12,5Q10,2 8,3M12,5Q14,2 16,3',rain:'M6,13C2,13 2,8 6,8C7,4 13,3.500 14.500,7.500C19.500,6.500 21,13 17,13ZM7,16L6,19M12,16L11,19M17,16L16,19M9.500,19L8.500,22M14.500,19L13.500,22',
  comet:'O16.500,16.500,4.500M13,13L3,3M16,11.700L9.500,3M11.700,16L3,9.500',pie:'M11,13V3.500A9.300,9.300 0 1 0 20.500,13ZM14,10V2.500A8.500,8.500 0 0 1 21.500,10Z',ruler:'M2,16L16,2L22,8L8,22ZM5,13L7,15M8,10L11,13M11,7L13,9M14,4L17,7',eclipse:'O12,12,5.500M12,3.500V1.500M12,22.500V20.500M3.500,12H1.500M22.500,12H20.500M6,6L4.500,4.500M18,6L19.500,4.500M6,18L4.500,19.500M18,18L19.500,19.500M9.500,7.200A6.500,6.500 0 0 0 9.500,16.800',
  turnip:'M12,22.500C11,19 4,18 4,12.500C4,9 7.500,8 12,8C16.500,8 20,9 20,12.500C20,18 13,19 12,22.500ZM12,8C11,5 8,4 6.500,2.500M12,8V2M12,8C13,5 16,4 17.500,2.500M4.300,11.500Q12,14.500 19.700,11.500',packet:'M5,3H19V21H5ZM5,6.500H19M12,18V12.500M12,15C9,15 8.500,12.500 8.500,11C11,11 12,12.500 12,15M12,13C15,13 15.500,10.500 15.500,9C13,9 12,10.500 12,13',
  footprint:'M12,22C9,20 9.500,15 8,12L3,5L9.500,9.500L12,2L14.500,9.500L21,5L16,12C14.500,15 15,20 12,22Z',cassette:'M2,5H22V19H2ZO8,11.500,2.200O16,11.500,2.200M10.200,11.500H13.800M6,19L7.500,15.500H16.500L18,19'};
const ksD=Object.create(null);
/* a drawing as one path */
function ksPath(k){
  if(ksD[k])return ksD[k];const q=v=>+(+v).toFixed(2);
  return ksD[k]=String(KS_ART[k]||'').replace(/O([\d.]+),([\d.]+),([\d.]+)/g,(m,x,y,r)=>`M${q(x-r)},${y}a${r},${r} 0 1 0 ${q(2*r)},0a${r},${r} 0 1 0 ${q(-2*r)},0`)
    .replace(/S([\d.]+),([\d.]+),([\d.]+),([\d.]+),(\d+)/g,(m,x,y,R,r,n)=>{let d='';for(let i=0;i<2*n;i++){const a=-Math.PI/2+i*Math.PI/n,t=i%2?r:R;d+=(i?'L':'M')+q(+x+t*Math.cos(a))+','+q(+y+t*Math.sin(a));}return d+'Z';});
}
/* ── the pieces: id → what it is; and the edict's three by its id ── */
const KS=Object.create(null),KS_OF=Object.create(null),KS_KIND={t:'title',s:'stamp',p:'pattern',n:'pin'};
KS_ROWS.split('\n').forEach((row,i)=>{
  const [ed,...A]=row.split('|'),is=ISSUE_BY_ID[ed];
  KS_OF[ed]=A.map((a,j)=>{
    const [k,...v]=a.split(':'),id=(k==='n'?'pn':k)+'-k'+(i+1)+'abc'[j],r=KS[id]={k,ed,o:j};let n=v[0];
    if(k==='s'){const q=a.slice(5),[x,y]=q.split(/[;/]/);Object.assign(r,{ink:v[0][0],sh:v[0][1],x,y});n=x+(q.includes(';')?', ':' ')+y;}
    else if(k==='p'){r.art=v[0];n=v[1];}else if(k==='n'){r.art=v[0];r.col=v[1];n=v[2];}
    UNLOCKS[id]={k:KS_KIND[k],n,src:'edict',ed};
    if(is&&is.o[j])is.o[j].e.ul=[id];
    return id;});
});
/* a list of keepsakes and of nothing else: an answer that brings one can still be taken back, and given together with another
   (2026-12-27-edict-hooks.js) */
const ksAll=v=>Array.isArray(v)&&v.length>0&&v.every(u=>typeof u==='string'&&!!KS[u]);
/* who tells of it, and where it is chosen (UL_NOTE in 0530) */
Object.assign(UL_NOTE,{title:UL_NOTE.title||['Heralds','Customise › Epithet'],stamp:['Stamp office','Customise › Decrees'],pattern:['Banner makers','Customise › Banner']});
achUnlockWords=(f=>u=>KS[u]&&KS[u].k==='s'?`the decree stamp “${UNLOCKS[u].n}”`:f(u))(achUnlockWords);
uxUnlockInfo=(f=>function(id){return KS[id]?{label:'Go to your edicts',view:'issues',target:'.vh'}:f.apply(this,arguments);})(uxUnlockInfo);

/* ── drawn: the stamp, the pattern behind the banner, the sign over the capital ── */
czStampArt=(f=>function(s){const r=KS[s];return r?`<span class="cz-enx cz-enx-ks ks-${r.ink} ks-${r.sh}">${esc(r.x)}<span>${esc(r.y)}</span></span>`:f.apply(this,arguments);})(czStampArt);
czPatSVG=(f=>function(p,seed,mini){
  const r=KS[p];if(!r)return f.apply(this,arguments);
  const id='czp'+(++czSeq),d=ksPath(r.art),g=(x,y,a)=>`<path d="${d}" transform="translate(${x},${y}) rotate(${a} 15 15) scale(1.25)"/>`;
  return `<svg class="czp${mini?' mini':''}" viewBox="${mini?'0 0 276 150':'0 0 1000 320'}" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="92" height="80" patternUnits="userSpaceOnUse"><g fill="none" stroke="currentColor" stroke-width="${mini?1.5:.95}" stroke-linecap="round" stroke-linejoin="round">${g(8,5,-8)+g(54,45,8)}</g></pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;
})(czPatSVG);
pnSVG=(f=>function(id){const h=f.apply(this,arguments),r=KS[id];
  return r?h.replace('</svg>',()=>`<path d="M58,46V34" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/><circle cx="58" cy="21" r="14" fill="${r.col}" stroke="currentColor" stroke-width="1.200"/><path d="${ksPath(r.art)}" transform="translate(48.400,11.400) scale(.8)" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/></svg>`):h;})(pnSVG);
/* on the map: lower right of the capital like the other markers, moved down clear of any name label */
const ksP2=Object.create(null);
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let r=null;try{r=KS[cz(x.n).pn];}catch(e){}if(!r)return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-25*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+18*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const cx=bx+8*u,cy=by-16*u,R=8.800*u,p=ksP2[r.art]||(ksP2[r.art]=new Path2D(ksPath(r.art)));
    g.save();g.lineCap='round';g.lineJoin='round';
    /* a paper halo first, so the sign reads on land of any colour */
    for(const [c,w] of [[M.col.sheet,4.500],[M.col.ink,1.700]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(cx,by);g.lineTo(cx,cy+R);g.stroke();}
    g.beginPath();g.arc(cx,cy,R,0,Math.PI*2);g.strokeStyle=M.col.sheet;g.lineWidth=3.600;g.stroke();g.fillStyle=r.col;g.fill();g.strokeStyle=M.col.ink;g.lineWidth=1;g.stroke();
    const k=.52*u;g.translate(cx-12*k,cy-12*k);g.scale(k,k);g.strokeStyle='#fff';g.lineWidth=2;g.stroke(p);g.restore();});
}});

/* ── on the edict: that an answer brings something, not what ── */
const KS_GIFT='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h16v9H4zM3 7.500h18V11H3zM12 7.500V20M12 7.500C9 7.500 7.500 6.500 7.500 5s2.800-2.200 4.500 2.500C13.700 2.800 16.500 3.500 16.500 5S15 7.500 12 7.500z"/></svg>';
edictRecap=(f=>function(n,x,full){
  const h=f.apply(this,arguments),L=full&&x&&KS_OF[x.id];if(!L||!n||n.npc)return h;
  const own=L.filter(u=>(n.ppx||[]).includes(u)).length;
  return h+`<p class="ks-hint" role="note">${KS_GIFT}<span>${own===3?'You have all three keepsakes of this edict.':`Every answer also brings a keepsake for Customise, each its own.${own?` <span>You have ${own===1?'one':'two'} of the three.</span>`:''}`}</span></p>`;
})(edictRecap);
/* ── under the decision: the piece itself, and the way to put it on ── */
const KS_WORD={t:'Epithet',s:'Decree stamp',p:'Banner pattern',n:'Marker over your capital'};
function ksPic(u,n){const r=KS[u];return r.k==='t'?`<span class="cz-tt">${esc(n.name)} <i>${esc(UNLOCKS[u].n)}</i></span>`:r.k==='s'?czStampArt(u,n):r.k==='p'?`<span class="cz-pt">${czPatSVG(u,1,1)}</span>`:pnSVG(u,n);}
function ksCard(n,u,fresh){
  const r=KS[u],on=czIsOn(u,n);
  return `<div class="ks-got" id="ks-got"><div class="ks-pic ks-pic-${r.k}" aria-hidden="true">${ksPic(u,n)}</div><div class="ks-b"><p><span class="ks-k">${fresh?'A keepsake of this decision':'A keepsake you already had'}</span><b>${esc(cap1(UNLOCKS[u].n))}</b><span class="ks-w">${KS_WORD[r.k]}</span></p>
    <div class="row">${on?'<span class="hint">In use</span>':`<button type="button" class="btn small" data-ks="use" data-id="${u}">Use it</button>`}<button type="button" class="btn ghost small" data-act="cz-show" data-id="${u}">See it in Customise</button></div></div></div>`;
}
resultView=(f=>function(){
  let h=f.apply(this,arguments);const r=S.result,n=S.nation,u=r&&r.o>=0&&KS_OF[r.id]&&KS_OF[r.id][r.o];
  if(!u||!n||typeof h!=='string'||!(n.ppx||[]).includes(u))return h;
  /* the line that names it (geoAfter in 0530) gives way to the card */
  const w=achUnlockWords(u),g=(r.geo||[]).find(a=>a&&String(a[1]).startsWith('New for your nation: ')&&a[1].includes(w));
  /* (two answers given together bring two: then the line stays, and names both) */
  if(g&&g[1].startsWith('New for your nation: '+w+'. '))h=h.replace(`<span><b>${esc(g[0])}</b> · ${esc(g[1])}</span>`,()=>'').replace('<div class="polchg"></div>','');
  const i=h.indexOf('<p class="result-fx">'),j=i>=0?h.indexOf('</p>',i):-1;
  return j>=0?h.slice(0,j+4)+ksCard(n,u,!!g)+h.slice(j+4):h;
})(resultView);
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest?e.target.closest('[data-ks="use"]'):null,r=b&&KS[b.dataset.id];if(!r||!S.nation||OBS)return;
  czPick(czTryK(b.dataset.id),b.dataset.id);const c=document.querySelector('#ks-got .btn');if(c)c.focus({preventScroll:true});
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.KS=()=>({KS,KS_OF,KS_ROWS,KS_ART,ksPath,UNLOCKS,ISSUES,ISSUE_BY_ID,SAVE_BV});}catch(e){}

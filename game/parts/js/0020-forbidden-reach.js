/* ── the Forbidden Reach (docs/forbidden-reach.md; part 0, PR 5) ──
   The private test region, kept out of REGIONS on purpose: only REG_BY_ID knows it, so none of the fifty places that
   walk REGIONS can list it, count it, offer it or rank it. Its map is generated in the page (scripts/bake-maps.mjs
   bakes REGIONS alone, so there is no baked entry and bakedMap() answers nothing for it) and its land and computer
   nations are the page's own. jobs/fx/world.mjs returns it apart, as world.hidden, and functions/civic-data.json
   carries it apart in the same way; the server's regions, the currency job, the World Ranking and the statistics never
   see it. Only a Forbidden Reach test account may save into it, and only into the forbidden database (functions/db.js,
   functions/civic.js). The geography and the computer nations are written up in docs/forbidden-reach.md, under
   "5. The region itself, hidden", so they can be changed there.
   Between the two marks the build leaves only what any page may show of it, as for the lazy regions (regxFill below;
   docs/game-source.md, "Lazy regions"): the rest is a file only a page in the Reach loads (1 January 2027). */
/*FRX*/
const REGION_FR={
  id:'forbidden',
  name:'the Forbidden Reach',
  the:'the Forbidden Reach',
  short:'A region that appears on no map: broken continents, long archipelagos and open water',
  desc:'The sheets the cartographers threw away, stitched into a sea. Nothing here was ever surveyed twice, and the few states that admit to existing take their names from the parts of a map that are not the map: the margin, the legend, the fold. Operation Citadel Ares is tried here before the world hears of it.',
  /* room for about 30 testers and, from PR 10, about 40 computer nations, with land to spare: cap 350 sizes the grid
     (regGrid) to 443 x 278 hexes, about 41,900 of them land — more than Terra's 36,000, and plenty for seventy
     nations of some 120 hexes each. land 0.34 with isles 1.2 and 28 small cores breaks it into three large landmasses,
     a dozen lesser ones and some thirty islands rather than one continent; relief 0.38 keeps the mountains to the
     spines. The latitudes cross the equator, so a tester meets every climate the game has without leaving the region.
     Its map is baked into a file of its own that only a page in the Reach loads (scripts/bake-maps.mjs, reachScript;
     build.py, maps-reach; 11 December 2026): such a page used to generate all of it on every load, about half a second
     on a laptop and two on a phone. */
  geo:{land:0.34, cores:28, size:0.035, isles:1.2, relief:0.38, wet:0.45, forest:0.6, lat:[34,-22]},
  cap:350,
  /* no frontier and no Southern Reaches: the Reach is wide enough already, and a grid that never grows is one thing
     less for a test region to carry */
  lands:['Nullmark','The Blank','The Margin','The Fold','Erratum','Omission','Cartouche','The Creased Shore','Terra Expuncta','Watermark','Palimpsest','The Dotted Line','Redaction','Addendum','Marginalia','The Errata Skerries','The Legend','Scale Bar','Compass Rose','The Gutter','Draft','Proof','Appendix','Footnote Isle','The Keyline','Overleaf','Verso','The Bleed','Hatching','The Deckle Edge','Colophon','Tracing','The Overprint','Ellipsis','Sic','Asterisk Isle','The Fair Copy','Stet','Obelus','The Pencil Line','Offcut','The Trim','Ibidem','The Last Sheet'],
  npcs:[
   {id:'npc-forbidden-nullmark', name:'Nullmark', pretitle:'Unlisted Republic', motto:'Officially, Nowhere', capital:'Blankhaven',
    leader:'Registrar', currency:'blank', animal:'grey heron', demonym:'Nullmarker',
    flag:{p:'bi-h', c:['#152450','#E8E4D8','#152450'], e:'none', ec:'#E8E4D8'},
    pop:96.5,
    s:[62,58,55,56,60,64,66,72,22,58,15,40,58,38,30,55,52,18,64,70],
    pol:['dataPrivacy','idCards','secularism','nameRegister'],
    fx:['the national census records the population as “approximately”','every official map of Nullmark is printed blank, at considerable expense','citizens are issued with a number at birth and a name only on request'],
    home:'coast', hawk:0.2, room:1.4,
    sport:'orienteering', dish:'bread and unlabelled cheese', faith:'none declared', lang:'Nullmarkish',
    voice:{sign:'Office of the Registrar, Blankhaven', open:'Your letter reached an address that does not exist, which is how we know it was meant for us.',
     lines:['The Registrar acknowledges your letter and has filed it under nothing in particular.','We are not on your map. We would be grateful if it stayed that way.','Visitors are welcome, so long as they do not write any of it down.']},
    cities:{names:['Ledgerton','Quietport'], cap:['harbour','library','market','hospital'], extra:[['harbour','library'],['market']]}},

   {id:'npc-forbidden-errata', name:'Errata', pretitle:'Corrected Commonwealth', motto:'See Previous Edition', capital:'Amendhall',
    leader:'Corrector General', currency:'emendation', animal:'magpie', demonym:'Erratan',
    flag:{p:'stripes', c:['#C8102E','#E8E4D8','#C8102E'], e:'star', ec:'#E8E4D8'},
    pop:14.2,
    s:[70,52,74,48,72,66,78,58,28,54,20,18,66,15,25,60,70,42,74,80],
    pol:['proportionalRep','freeUniversity','whistleblowerProtection','rightToRepair','votesAt16'],
    fx:['every law is published with a list of the mistakes in the law before it','the constitution has been corrected eleven times and is now shorter than its errata','a minister who is wrong in public is thanked, in writing, by the Corrector General'],
    home:'isle', hawk:0.06, room:1.6,
    sport:'proofreading, competitively', dish:'second-attempt fish stew', faith:'the Benefit of the Doubt', lang:'Erratan',
    voice:{sign:'The Corrector General, Amendhall', open:'Your letter has been read twice. The second reading was the useful one.',
     lines:['We found four errors in our own reply and have enclosed them separately.','Errata does not hold grudges. It holds a very long list, which is different.','Should you visit, bring a pencil. Everyone here has one and nobody will lend you theirs.']},
    cities:{names:['Secondprint','Marginsend'], cap:['harbour','university','theatre'], extra:[['harbour','university'],['library']]}},

   {id:'npc-forbidden-palimpsest', name:'Palimpsest', pretitle:'Twice-Written Kingdom', motto:'What Was Here Before', capital:'Scrapeton',
    leader:'the Overwriter', currency:'scrape', animal:'moth', demonym:'Palimpseste',
    flag:{p:'border', c:['#5A2D82','#F2C230','#5A2D82'], e:'crown', ec:'#F2C230'},
    pop:214.8,
    s:[38,46,30,50,34,52,48,62,40,42,70,88,46,58,52,48,82,56,36,66],
    pol:['monarchy','stateReligion','flagProtection','censorship','artisanProtection'],
    fx:['the kingdom has been founded four times and counts them all as the first','every new palace is built from the stones of the last one, which was also a palace','the royal archive keeps only the documents that were written over something else'],
    home:'inland', hawk:0.4, room:1.3,
    sport:'relic carrying', dish:'yesterday’s stew, improved', faith:'the Older Faith', lang:'Old Palimpsestine',
    voice:{sign:'The Overwriter’s Scriptorium, Scrapeton', open:'Your letter was written upon an older letter, as all letters here are. We hope you do not mind that we could still read the first one.',
     lines:['The Overwriter has considered your request, as three earlier Overwriters considered it before.','Nothing is new in Palimpsest. This is meant kindly.','If you visit, do not ask what the palace used to be. It takes an afternoon.']},
    cities:{names:['Undertext','Vellum'], cap:['cathedral','fortress','market','housing'], extra:[['cathedral','market'],['housing']]}},

   {id:'npc-forbidden-marginalia', name:'Marginalia', pretitle:'Free Cities of the Margin', motto:'Written in the Space Left Over', capital:'Sidenote',
    leader:'First Annotator', currency:'gloss', animal:'wren', demonym:'Marginal',
    flag:{p:'pale', c:['#1E7B3C','#F2C230','#1E7B3C'], e:'tree', ec:'#E8E4D8'},
    pop:41.6,
    s:[78,70,76,62,74,68,70,66,20,76,25,22,80,8,18,50,86,74,58,88],
    pol:['directDemocracy','artsCouncil','carFree','openBorders','fourDay','marriageEquality'],
    fx:['the city council meets in the margins of the market square, and only when there is room','every public building carries the opinions of whoever last used it, in ink','the national anthem is a footnote to somebody else’s national anthem'],
    home:'coast', hawk:0.04, room:1.55,
    sport:'kite flying', dish:'small plates, many of them', faith:'the Hundred Small Gods', lang:'Marginal',
    voice:{sign:'The First Annotator, Sidenote', open:'Your letter arrived and has already been commented on by nine people, four of whom live here.',
     lines:['Marginalia agrees with you, mostly, and has written why in the margin.','We are a small country in the gap between larger ones. It suits us.','Visitors are welcome. Please add something to the wall before you leave.']},
    cities:{names:['Glosshaven','Asidebury'], cap:['harbour','theatre','market','university'], extra:[['harbour','theatre'],['market']]}},

   {id:'npc-forbidden-keyline', name:'Keyline', pretitle:'Surveyors’ Directorate', motto:'Measure Twice, Mention Never', capital:'Benchmark',
    leader:'Chief Surveyor', currency:'chain', animal:'sand ibis', demonym:'Keyliner',
    flag:{p:'cross', c:['#4A4A4A','#E8E4D8','#0F6E67'], e:'diamond', ec:'#E8E4D8'},
    pop:132.9,
    s:[30,64,26,62,44,58,72,78,18,38,12,66,44,72,38,62,34,10,86,44],
    pol:['conscription','surveillance','counterIntel','industrialStrategy','spyAgency','fortifications'],
    fx:['the national border is accurate to a hand’s breadth and is remeasured every spring','publishing a map of Keyline carries a fine the size of the map','the Chief Surveyor’s hat is a theodolite and is treated as one'],
    home:'inland', hawk:0.6, room:1.35,
    sport:'levelling', dish:'ration bread with precisely measured butter', faith:'a professional respect for the horizon', lang:'Keyline Standard',
    voice:{sign:'Office of the Chief Surveyor, Benchmark', open:'Your letter arrived at 11.42, having travelled 214 miles. We have logged both figures.',
     lines:['The Directorate notes your position and has marked it, lightly, in pencil.','We have no comment on our military. We have measured it, but we have no comment.','Visitors must stay on the marked line. There is a marked line.']},
    cities:{names:['Triangulation','Datum'], cap:['barracks','fortress','factory','university'], extra:[['barracks','factory'],['mine']]}},

   {id:'npc-forbidden-overleaf', name:'Overleaf', pretitle:'Archipelagic Union', motto:'Continued on the Other Side', capital:'Turnpage',
    leader:'Speaker of the Verso', currency:'leaf', animal:'flying fish', demonym:'Overleafer',
    flag:{p:'canton', c:['#57A6DE','#1C4D9E','#FFFFFF'], e:'anchor', ec:'#1C4D9E'},
    pop:7.8,
    s:[74,62,72,58,66,72,68,70,16,84,28,26,78,12,14,46,64,86,60,58],
    pol:['navalFleet','fishingQuotas','wildlife','freeTransit','whalingBan','universalHealth'],
    fx:['every island takes the chair of the Union for one week, in no fixed order','a law passed on one island must be read aloud on the next before it counts','the Union has 61 islands, 62 ferries and one timetable, which is aspirational'],
    home:'isle', hawk:0.05, room:1.65,
    sport:'open-water swimming', dish:'flying fish with lime', faith:'the Turning Tide', lang:'Overleaf Creole',
    voice:{sign:'The Speaker of the Verso, Turnpage', open:'Your letter came by ferry, then by a second ferry, and was read on the way.',
     lines:['The Union thanks you. The chair changes on Thursday, so please write again then as well.','We are a great many small places pretending to be one large one, and it works.','If you visit, take the early ferry. There is only the early ferry.']},
    cities:{names:['Recto','Latefolio'], cap:['harbour','market','hospital'], extra:[['harbour'],['harbour','farm']]}},

   /* ── the second wave (PR 10, 11 December 2026): 25 more, placed after the first six so those keep their capitals
      (wave:2). on: the landmass that bears its name, where it stands. land: the hexes it holds, where they should not
      follow from its people (npcLandOf). roads and bridges: a network of its own, laid out on the map when the page
      needs it (frNpcRoutes) ── */

   /* the two great powers, 200 hexes each */
   {id:'npc-forbidden-graticule', name:'Graticule', pretitle:'Gridded Dominion', motto:'Every Square Accounted For', capital:'Intersection',
    leader:'Grand Gridmaster', currency:'square', animal:'grey heron', demonym:'Graticulan',
    flag:{p:'quarters', c:['#1C4D9E','#E8E4D8','#1C4D9E'], e:'cog', ec:'#E8E4D8'},
    pop:360, land:200, wave:2, roads:true, bridges:2,
    s:[40,70,35,64,50,62,70,76,20,36,18,62,50,66,34,58,40,24,78,52],
    pol:['industrialStrategy','idCards','conscription','strategicReserves','heightLimit','freeTransit'],
    fx:['every street in the Dominion runs north to south or east to west, and the one that did not has been corrected','addresses are given as two numbers and a sigh','the Grand Gridmaster has never turned a corner without filing a form first'],
    home:'inland', hawk:0.45, room:1.3,
    sport:'grid racing', dish:'square dumplings, served in rows', faith:'the Right Angle', lang:'Graticulan',
    voice:{sign:'The Grand Gridmaster, Intersection', open:'Your letter reached us at square 41 by 17 and was forwarded, in a straight line, to the proper desk.',
     lines:['The Dominion has placed your nation on its grid. You occupy several squares and we are watching all of them.','Graticule is large because it was measured generously. We do not apologise for the margin of error.','Visitors may travel in any direction, provided it is one of the four.']},
    cities:{names:['Northing','Easting','Parallel','Quadrant','Crosshair','Tenth Line'], cap:['fortress','university','market','factory'], extra:[['factory','market'],['farm','market'],['barracks','fortress'],['university'],['mine','sawmill'],['farm']]}},

   {id:'npc-forbidden-mappamundi', name:'Mappa Mundi', pretitle:'Illuminated Empire', motto:'Here Be Dragons', capital:'Centrepoint',
    leader:'the Illuminator', currency:'gilt', animal:'monitor lizard', demonym:'Mundane',
    flag:{p:'centre', c:['#8C1D18','#F2C230','#E8E4D8'], e:'sun', ec:'#F2C230'},
    pop:300, land:200, wave:2, roads:true, bridges:1,
    s:[44,48,40,46,40,50,54,58,34,70,76,74,56,54,48,44,88,66,30,84],
    pol:['monarchy','stateReligion','artsCouncil','forestProtection','wildlife','leaderPortraits'],
    fx:['the empire’s maps put the capital at the centre of the world, and so, for tax purposes, does the empire','the edges of the realm are drawn with sea serpents, and the coastguard is required to look for them','three provinces exist only on the official map, and each sends a delegate to court every year regardless'],
    home:'inland', hawk:0.35, room:1.35,
    sport:'dragon spotting', dish:'spiced pie in the shape of the known world', faith:'the Church of the Edge of the Page', lang:'High Mundane',
    voice:{sign:'The Illuminator’s Scriptorium, Centrepoint', open:'Your letter has been received and illuminated. The capitals took a fortnight; the gold leaf is extra.',
     lines:['The Empire has drawn your nation into the margin, beside a dragon. It is a respectable dragon.','We do not know where our borders end. Nobody has come back to say.','If you visit, keep to the coloured parts of the map. The rest is still being decided.']},
    cities:{names:['Gilt Edge','Monstermouth','Far Margin','Pilgrim’s Rest','Orbis'], cap:['cathedral','theatre','library','market'], extra:[['cathedral','market'],['wall','farm'],['wall','barracks'],['cathedral'],['theatre','farm']]}},

   /* several cities each, joined by roads, some with a bridge */
   {id:'npc-forbidden-cartouche', name:'Cartouche', on:'Cartouche', pretitle:'Ornamental Monarchy', motto:'Framed in Gold', capital:'Scrollwork',
    leader:'Queen Regnant', currency:'flourish', animal:'peacock', demonym:'Cartouchian',
    flag:{p:'border', c:['#0F6E67','#F2C230','#0F6E67'], e:'crown', ec:'#F2C230'},
    pop:120, land:64, wave:2, roads:true,
    s:[54,62,48,72,36,64,62,66,26,52,44,68,64,36,40,42,84,82,46,58],
    pol:['monarchy','artsCouncil','heightLimit','flagProtection','namingRights'],
    fx:['every public notice is framed in a cartouche, and the frame costs more than the notice','the Queen’s title runs to eleven lines and is abbreviated, by law, to nine','a new town is not legally founded until its name has been painted inside a scroll'],
    home:'coast', hawk:0.2, room:1.45,
    sport:'gilding', dish:'pastry with a decorative border', faith:'the Gracious Flourish', lang:'Cartouchian',
    voice:{sign:'Her Majesty’s Cabinet of Frames, Scrollwork', open:'Your letter has been received and framed. It is hanging in the east corridor, slightly crooked.',
     lines:['Her Majesty thanks you most ornamentally.','Cartouche is not large, but every part of it is decorated.','Visitors are welcome. Kindly do not lean on the borders; they are load-bearing.']},
    cities:{names:['Strapwork','Gilded Bay','Volute'], cap:['harbour','theatre','market','library'], extra:[['harbour','market'],['harbour','theatre'],['farm']]}},

   {id:'npc-forbidden-portolan', name:'Portolan', pretitle:'Maritime Republic', motto:'Every Harbour Named', capital:'Compass Quay',
    leader:'Doge of Charts', currency:'league', animal:'shearwater', demonym:'Portolani',
    flag:{p:'saltire', c:['#1C4D9E','#E8E4D8','#C8102E'], e:'anchor', ec:'#E8E4D8'},
    pop:95, land:60, wave:2, roads:true, bridges:2,
    s:[66,74,64,66,54,62,60,62,30,58,30,40,66,30,32,46,64,70,62,50],
    pol:['navalFleet','fishingQuotas','skilledVisas','proportionalRep','whalingBan'],
    fx:['the coastline is charted to the last rock, and the interior is labelled “probably fine”','every harbour master is elected by the ships that use the harbour','rhumb lines are painted across the main square so that nobody crosses it at an improper bearing'],
    home:'coast', hawk:0.15, room:1.5,
    sport:'regatta', dish:'salt cod with capers', faith:'the Thirty-Two Winds', lang:'Portolani',
    voice:{sign:'The Doge of Charts, Compass Quay', open:'Your letter came in on the morning tide and was logged by three harbour masters, who disagree about the time.',
     lines:['The Republic trades with anyone whose coast it has drawn, and it has drawn yours.','We do not go inland. Inland does not come to us. It is a good arrangement.','If you visit, arrive by sea. The roads are newer than the charts and less reliable.']},
    cities:{names:['Leeward','Rhumbhaven','Saltmark'], cap:['harbour','market','university'], extra:[['harbour','market'],['harbour'],['harbour','farm']]}},

   {id:'npc-forbidden-cadastre', name:'Cadastre', pretitle:'Registered Republic', motto:'Every Plot on Paper', capital:'Deedsworth',
    leader:'Registrar of Parcels', currency:'parcel', animal:'mole', demonym:'Cadastral',
    flag:{p:'tri-v', c:['#4A4A4A','#E8E4D8','#1E7B3C'], e:'diamond', ec:'#4A4A4A'},
    pop:110, land:58, wave:2, roads:true,
    s:[58,66,54,62,52,60,64,70,22,48,26,52,54,40,28,62,42,20,60,46],
    pol:['nameRegister','idCards','inheritanceTax','farmSubsidies','termLimits'],
    fx:['every square yard of the republic belongs to someone, and the register says who, in triplicate','a hedge moved without a permit is moved back at night by the Registrar’s men','children are given a plot number at birth and a name a few weeks later'],
    home:'inland', hawk:0.25, room:1.4,
    sport:'boundary walking', dish:'parcel pies, labelled', faith:'the Rightful Owner', lang:'Cadastral',
    voice:{sign:'Office of the Registrar of Parcels, Deedsworth', open:'Your letter has been entered in the register as parcel 7, lot 12, held freehold by you.',
     lines:['The Republic recognises your borders, provisionally, pending survey.','Cadastre owns nothing it has not written down, and writes down everything.','Visitors may cross any field with a stamped pass. The pass is a separate field.']},
    cities:{names:['Freehold','Boundary Stone','Lot Nine'], cap:['library','market','farm','university'], extra:[['farm','market'],['farm'],['mine','housing']]}},

   {id:'npc-forbidden-rhumbline', name:'Rhumbline', pretitle:'Navigators’ League', motto:'Hold the Bearing', capital:'Constant Heading',
    leader:'Master Navigator', currency:'bearing', animal:'albatross', demonym:'Rhumbliner',
    flag:{p:'diag', c:['#57A6DE','#1C4D9E','#FFFFFF'], e:'star', ec:'#FFFFFF'},
    pop:70, land:50, wave:2, roads:true, bridges:1,
    s:[64,60,60,58,58,64,62,64,24,66,22,34,70,28,22,48,58,62,66,62],
    pol:['navalFleet','freeTransit','wildlife','fourDay','sortition'],
    fx:['the League’s roads never turn; they spiral, very slowly, toward the pole','a navigator who changes course without a reason is fined one degree','the national anthem is sung on a single, unwavering note'],
    home:'coast', hawk:0.12, room:1.5,
    sport:'compass orienteering', dish:'ship’s biscuit, slightly sweetened', faith:'the Steady Needle', lang:'Rhumbline Cant',
    voice:{sign:'The Master Navigator, Constant Heading', open:'Your letter came to us on a bearing of 238 degrees and never once deviated. We were impressed.',
     lines:['The League will hold its course toward you, as long as you are where you were.','We are not stubborn. We are consistent, which is different and easier to chart.','If you visit, pick a direction and keep to it. We will meet you somewhere along it.']},
    cities:{names:['Loxodrome','True North','Variation'], cap:['harbour','university','market'], extra:[['harbour'],['harbour','library'],['farm']]}},

   {id:'npc-forbidden-incunabula', name:'Incunabula', pretitle:'Cradle Kingdom', motto:'First Off the Press', capital:'Typeset',
    leader:'Master Printer', currency:'quire', animal:'stag beetle', demonym:'Incunabular',
    flag:{p:'tri-h', c:['#2B2B2B','#E8E4D8','#8C1D18'], e:'crown', ec:'#8C1D18'},
    pop:85, land:52, wave:2, roads:true,
    s:[50,54,44,52,44,56,80,60,28,50,58,72,56,44,36,50,80,54,58,60],
    pol:['monarchy','censorship','freeUniversity','artisanProtection','sundayClosing'],
    fx:['the first book printed in the kingdom is kept under glass and is consulted on matters of state','typesetters outrank barons, and the royal family is set in a typeface of its own','every citizen receives a printed copy of the law, which is out of date by the time it is bound'],
    home:'inland', hawk:0.3, room:1.4,
    sport:'speed setting', dish:'black-letter bread', faith:'the Holy Imprint', lang:'Old Incunabular',
    voice:{sign:'The Master Printer’s Shop, Typeset', open:'Your letter was received, set in type, proofed and printed in an edition of forty.',
     lines:['The Kingdom is older than printing and is still getting used to it.','Our reply is late because a letter was set upside down and the whole page had to be redone.','If you visit, mind the ink. The ink is everywhere.']},
    cities:{names:['Blackletter','Chase','Pressfield'], cap:['library','cathedral','university','market'], extra:[['library','market'],['factory'],['farm','library']]}},

   {id:'npc-forbidden-imprimatur', name:'Imprimatur', pretitle:'Licensed State', motto:'Let It Be Printed', capital:'Approval',
    leader:'Grand Licenser', currency:'permit', animal:'black kite', demonym:'Imprimaturan',
    flag:{p:'bi-h', c:['#C8102E','#2B2B2B','#E8E4D8'], e:'star', ec:'#E8E4D8'},
    pop:105, land:56, wave:2, roads:true,
    s:[24,56,20,54,38,54,56,74,18,40,50,78,38,74,54,60,36,16,52,40],
    pol:['censorship','surveillance','conscription','borderWall','youthCurfew','flagProtection'],
    fx:['nothing may be printed, painted or said loudly without the Grand Licenser’s stamp','the stamp itself was licensed by an earlier stamp, which is kept in a vault','the newspapers are excellent, and all of them say the same thing'],
    home:'inland', hawk:0.55, room:1.3,
    sport:'stamp collecting, which is compulsory', dish:'approved stew', faith:'the Authorised Version', lang:'Imprimaturan',
    voice:{sign:'The Grand Licenser’s Office, Approval', open:'Your letter has been examined and found printable. Some passages have been improved.',
     lines:['The State grants your nation permission to exist, renewable annually.','Imprimatur’s army is licensed, numbered and very well rehearsed.','Visitors require a permit to enter and a second permit to enjoy themselves.']},
    cities:{names:['Nihil Obstat','Censor’s Gate','Stampwell'], cap:['fortress','barracks','library','factory'], extra:[['barracks','wall'],['fortress'],['factory','mine']]}},

   /* middling nations */
   {id:'npc-forbidden-neatline', name:'Neatline', pretitle:'Bordered Confederation', motto:'Nothing Beyond the Frame', capital:'Straightedge',
    leader:'Keeper of the Edge', currency:'rule', animal:'hedgehog', demonym:'Neatliner',
    flag:{p:'border', c:['#E8E4D8','#2B2B2B','#E8E4D8'], e:'disc', ec:'#2B2B2B'},
    pop:60, wave:2,
    s:[60,58,58,56,56,62,60,72,20,62,24,56,60,42,24,52,50,30,56,44],
    pol:['borderWall','noiseLimits','plasticBagBan','gunControl'],
    fx:['the border is a single fine black line, repainted weekly by volunteers','anything that does not fit inside the frame is politely asked to leave','the Confederation’s maps show nothing outside it, not even the sea'],
    home:'inland', hawk:0.2, room:1.45,
    sport:'edge running', dish:'tidy sandwiches, crusts removed', faith:'the Clean Margin', lang:'Neatline',
    voice:{sign:'The Keeper of the Edge, Straightedge', open:'Your letter arrived just inside the border, which we were glad of.',
     lines:['The Confederation keeps to itself, and keeps itself very tidy.','Neatline has no quarrel with you, provided you stay where you are drawn.','If you visit, wipe your feet at the border. There is a mat.']},
    cities:{names:['Ruled Edge','Cornermark'], cap:['market','wall','library'], extra:[['farm','wall'],['market']]}},

   {id:'npc-forbidden-hachure', name:'Hachure', pretitle:'Hill Cantons', motto:'Steeper Than It Looks', capital:'Shadeslope',
    leader:'Canton Elder', currency:'stroke', animal:'ibex', demonym:'Hachurese',
    flag:{p:'chevron', c:['#4A4A4A','#E8E4D8','#1E7B3C'], e:'mountain', ec:'#E8E4D8'},
    pop:48, wave:2,
    s:[66,52,70,54,60,66,58,70,16,74,40,58,62,56,18,44,54,58,50,48],
    pol:['directDemocracy','mountainTroops','reservists','federalism','forestProtection'],
    fx:['every hill is drawn with so many little lines that the maps are mostly ink','a canton’s vote counts for more the steeper it is','the cantons have never been invaded, mostly because nobody could work out which way was up'],
    home:'inland', hawk:0.3, room:1.4,
    sport:'uphill skiing', dish:'mountain cheese, aged on a slope', faith:'the Long Shadow', lang:'Hachurese',
    voice:{sign:'The Canton Elders, Shadeslope', open:'Your letter was carried up to us by mule. The mule sends its regards.',
     lines:['The Cantons have discussed your letter in all eleven valleys and reached nine conclusions.','We are a quiet people on loud mountains.','If you visit, bring boots. The roads go up both ways.']},
    cities:{names:['Steepwick','Ridgestroke'], cap:['fortress','farm','mine'], extra:[['mine','barracks'],['farm']]}},

   {id:'npc-forbidden-isobar', name:'Isobar', pretitle:'Commonwealth of Even Pressure', motto:'Steady As She Blows', capital:'Millibar',
    leader:'Chief Forecaster', currency:'front', animal:'storm petrel', demonym:'Isobaric',
    flag:{p:'stripes', c:['#57A6DE','#FFFFFF','#57A6DE'], e:'sun', ec:'#F2C230'},
    pop:52, wave:2,
    s:[70,60,66,58,64,70,70,66,20,78,18,30,64,22,18,56,56,44,80,70],
    pol:['weatherControl','emissions','carbonTax','universalHealth','rightToDisconnect'],
    fx:['the weather forecast is binding, and the weather is fined when it is wrong','parliament sits only under high pressure and adjourns when a low comes in','every citizen carries a small barometer and is expected to consult it before speaking'],
    home:'coast', hawk:0.1, room:1.55,
    sport:'kite sailing', dish:'fog soup', faith:'the Prevailing Wind', lang:'Isobaric',
    voice:{sign:'The Chief Forecaster, Millibar', open:'Your letter arrived with a cold front behind it. We have filed both.',
     lines:['The Commonwealth expects relations with you to be settled, with a chance of showers later.','Isobar does not do sudden changes. We do gradual ones, with plenty of warning.','If you visit, bring a coat. We will have told you to.']},
    cities:{names:['Highpressure','Lowmoor'], cap:['harbour','university','hospital'], extra:[['harbour','farm'],['library']]}},

   {id:'npc-forbidden-colophon', name:'Colophon', on:'Colophon', pretitle:'Printers’ Republic', motto:'The Last Word', capital:'Finis',
    leader:'Chair of the Press', currency:'imprint', animal:'raven', demonym:'Colophonian',
    flag:{p:'tri-v', c:['#2B2B2B','#E8E4D8','#2B2B2B'], e:'disc', ec:'#C8102E'},
    pop:38, wave:2,
    s:[72,56,70,54,62,60,74,62,24,58,20,34,62,18,22,50,82,50,60,64],
    pol:['proportionalRep','artsCouncil','freeUniversity','unionRecognition','rightToRepair'],
    fx:['every law ends with a note saying who set it, in what type, and on which press','the republic always speaks last at international meetings, and insists on it','its history books begin at the end and are none the worse for it'],
    home:'coast', hawk:0.08, room:1.55,
    sport:'ink rolling', dish:'printer’s pie, which is everything left over', faith:'the Closing Device', lang:'Colophonian',
    voice:{sign:'The Chair of the Press, Finis', open:'Your letter has been printed, bound and given a little emblem at the end, as all things are here.',
     lines:['The Republic will have the last word on this matter. We always do.','Colophon is small and comes at the end of things, which suits a nation of printers.','If you visit, stay till the end. That is when we put the drinks out.']},
    cities:{names:['Tailpiece','Fleuron'], cap:['harbour','library','theatre'], extra:[['factory','library'],['market']]}},

   {id:'npc-forbidden-stipple', name:'Stipple', pretitle:'Dotted Duchy', motto:'Many Small Points', capital:'Pointillé',
    leader:'Grand Duke', currency:'dot', animal:'ladybird', demonym:'Stippler',
    flag:{p:'plain', c:['#F2C230','#2B2B2B','#2B2B2B'], e:'disc', ec:'#2B2B2B'},
    pop:30, wave:2,
    s:[62,54,50,52,56,60,56,64,26,64,34,54,68,24,30,44,76,64,44,76],
    pol:['monarchy','artsCouncil','organicFarming','siesta'],
    fx:['the Duchy is made of so many villages that from a distance it looks like a shadow','its people never stand in a line; they stand in a pleasing scatter','the Grand Duke’s portrait is painted entirely in dots, and from close up he is not there at all'],
    home:'coast', hawk:0.1, room:1.5,
    sport:'dot-to-dot', dish:'peppercorn everything', faith:'the Gathering Points', lang:'Stippling',
    voice:{sign:'The Grand Duke’s Studio, Pointillé', open:'Your letter is being answered one small mark at a time. Stand back and it will make sense.',
     lines:['The Duchy sees the whole picture, eventually.','We are small up close and rather larger from far away.','If you visit, step back. Everyone here will tell you to step back.']},
    cities:{names:['Speckle','Grainfield'], cap:['harbour','theatre','market'], extra:[['farm','market'],['farm']]}},

   {id:'npc-forbidden-toponymy', name:'Toponymy', pretitle:'Republic of Names', motto:'Called What It Is', capital:'Nameplace',
    leader:'First Namer', currency:'syllable', animal:'mynah', demonym:'Toponymic',
    flag:{p:'bi-v', c:['#5A2D82','#E8E4D8','#5A2D82'], e:'star', ec:'#F2C230'},
    pop:44, wave:2,
    s:[68,52,62,50,58,58,68,62,24,56,28,44,58,30,26,48,72,46,56,80],
    pol:['nameRegister','directDemocracy','votesAt16','marriageEquality'],
    fx:['every hill, stream and lamp-post has a name, and several have had a referendum about it','a town that changes its name keeps the old one as a middle name','the capital was called something else until a committee met about it, which took eleven years'],
    home:'inland', hawk:0.15, room:1.45,
    sport:'competitive naming', dish:'the dish formerly known as stew', faith:'the Proper Noun', lang:'Toponymic',
    voice:{sign:'The First Namer, Nameplace', open:'Your letter was received and has been given a name. It is called Little Brook.',
     lines:['The Republic has named your nation, privately, something affectionate.','We have no unnamed places, only places whose names are under review.','If you visit, ask what anything is called. Then sit down; it is a long answer.']},
    cities:{names:['Formerly','Placename'], cap:['library','market','university'], extra:[['market','farm'],['library']]}},

   {id:'npc-forbidden-rubric', name:'Rubric', pretitle:'Red-Letter Theocracy', motto:'Written in Red', capital:'Vermilion',
    leader:'High Rubricator', currency:'red letter', animal:'cardinal', demonym:'Rubrican',
    flag:{p:'cross', c:['#C8102E','#E8E4D8','#C8102E'], e:'sun', ec:'#E8E4D8'},
    pop:66, wave:2,
    s:[34,48,30,46,40,52,58,66,22,50,90,82,50,58,40,46,70,44,34,56],
    pol:['stateReligion','blasphemy','sundayClosing','schoolUniforms','fortifications'],
    fx:['the important parts of every law are written in red, and the rest is legally optional','feast days are marked in red on the calendar, which is now almost entirely red','the High Rubricator’s pen holds a single drop of ink, refilled at a solemn ceremony'],
    home:'inland', hawk:0.35, room:1.35,
    sport:'illumination', dish:'red-pepper stew on feast days, which is every day', faith:'the Red-Letter Rite', lang:'Liturgical Rubrican',
    voice:{sign:'The High Rubricator, Vermilion', open:'Your letter was received. The important parts have been underlined in red for the council.',
     lines:['The Theocracy has read your letter in red and in black, and prefers the red.','Rubric keeps the rules. Most of them are in the margins, and all of them are red.','Visitors are welcome on any day not marked in red. We will let you know.']},
    cities:{names:['Minium','Redline'], cap:['cathedral','library','fortress'], extra:[['cathedral','farm'],['barracks']]}},

   {id:'npc-forbidden-azimuth', name:'Azimuth', pretitle:'Bearing Directorate', motto:'Measured From North', capital:'Zenith Point',
    leader:'Director of Angles', currency:'degree', animal:'osprey', demonym:'Azimuthal',
    flag:{p:'chevron', c:['#1C4D9E','#F2C230','#E8E4D8'], e:'star', ec:'#1C4D9E'},
    pop:34, wave:2,
    s:[50,60,48,58,50,60,66,70,20,54,16,50,56,48,26,52,44,40,74,54],
    pol:['coastalBatteries','navalFleet','space','industrialStrategy'],
    fx:['every building faces exactly north, which has made the south side of town rather dark','directions are given in degrees, and “left” is considered rude','the Directorate once declared war on a magnet and is still technically at war with it'],
    home:'coast', hawk:0.25, room:1.45,
    sport:'bearing-taking', dish:'fish cut at precise angles', faith:'True North', lang:'Azimuthal',
    voice:{sign:'The Director of Angles, Zenith Point', open:'Your letter arrived from a bearing of 71 degrees. We have adjusted our opinion of you by the same amount.',
     lines:['The Directorate has taken your bearing and finds it acceptable, within two degrees.','Azimuth is never lost. Occasionally it is somewhere it did not intend to be.','If you visit, face north when spoken to.']},
    cities:{names:['Bearing','Clockwise'], cap:['harbour','university','barracks'], extra:[['harbour','library'],['market']]}},

   /* small ones, a town or two */
   {id:'npc-forbidden-inset', name:'Inset', pretitle:'Boxed Isles', motto:'Not to Scale', capital:'Little Box',
    leader:'Chief of the Box', currency:'box', animal:'sea otter', demonym:'Insetter',
    flag:{p:'canton', c:['#57A6DE','#E8E4D8','#2B2B2B'], e:'none', ec:'#2B2B2B'},
    pop:3.1, wave:2,
    s:[72,50,70,50,66,62,58,74,12,82,30,40,76,8,14,40,56,60,46,72],
    pol:['whalingBan','wildlife','fishingQuotas'],
    fx:['on every map the isles are drawn in a little box in the corner, at a different scale from everything else','islanders believe the rest of the world is much smaller than it is, and are often right','the box is painted on the sea around the isles, and ships go round it'],
    home:'isle', hawk:0.03, room:1.7,
    sport:'rock pooling', dish:'mussels in a small pot', faith:'the Corner of the Map', lang:'Inset',
    voice:{sign:'The Chief of the Box, Little Box', open:'Your letter arrived in our corner of the map, which is where all the post goes eventually.',
     lines:['The Isles are small, but you are seeing them enlarged.','Inset has no army. It has a box, which works most of the time.','If you visit, do not step outside the box. Nobody has ever said what happens.']},
    cities:{names:['Corner Cove'], cap:['harbour','market','hospital'], extra:[['harbour']]}},

   {id:'npc-forbidden-stet', name:'Stet', on:'Stet', pretitle:'Standing Duchy', motto:'Let It Stand', capital:'Undeleted',
    leader:'the Duke Who Stays', currency:'mark', animal:'tortoise', demonym:'Stettish',
    flag:{p:'bi-h', c:['#1E7B3C','#E8E4D8','#2B2B2B'], e:'tree', ec:'#E8E4D8'},
    pop:2.4, wave:2,
    s:[64,48,56,50,54,60,58,72,14,72,36,76,66,14,20,40,60,36,40,58],
    pol:['heightLimit','sundayClosing','forestProtection'],
    fx:['every change ever proposed to the Duchy has been crossed out, then marked to stand as it was','its oldest oak is a member of the council and has never voted for anything','the Duchy’s one law reads “as you were”'],
    home:'coast', hawk:0.05, room:1.65,
    sport:'standing still, at a high level', dish:'the same pie as last year', faith:'the Dotted Underline', lang:'Stettish',
    voice:{sign:'The Duke Who Stays, Undeleted', open:'Your letter proposed several changes. We have considered them and marked them all to stand as they were.',
     lines:['The Duchy wishes you well and will not be changing its mind.','Stet is very small and means to stay that way.','If you visit, you may change nothing, but you are welcome to look.']},
    cities:{names:['As Was'], cap:['harbour','library','farm'], extra:[['farm']]}},

   {id:'npc-forbidden-ibidem', name:'Ibidem', on:'Ibidem', pretitle:'Principality of the Same Place', motto:'As Above', capital:'Idem',
    leader:'Prince Ibid', currency:'ditto', animal:'grey parrot', demonym:'Ibidemite',
    flag:{p:'bi-v', c:['#E8E4D8','#E8E4D8','#2B2B2B'], e:'diamond', ec:'#2B2B2B'},
    pop:1.6, wave:2,
    s:[60,56,58,60,56,62,62,70,16,60,26,60,60,10,24,36,52,48,52,86],
    pol:['goldenPassports','gambling','siesta'],
    fx:['the principality’s laws all refer to the law above them, and the top one refers back to the bottom','its constitution is a copy of a neighbour’s, with the names crossed out','the Prince has a twin who is also Prince, for reference'],
    home:'coast', hawk:0.04, room:1.7,
    sport:'repetition', dish:'the same again', faith:'the Previous Citation', lang:'Ibidemic',
    voice:{sign:'Prince Ibid, Idem', open:'Your letter was received. See your letter.',
     lines:['The Principality agrees with your previous letter, which agreed with ours.','Ibidem is a small place. It is also the same small place, which is reassuring.','If you visit, you will find it exactly as described, wherever it was described.']},
    cities:{names:['Op. Cit.'], cap:['harbour','market'], extra:[['market']]}},

   {id:'npc-forbidden-obelus', name:'Obelus', on:'Obelus', pretitle:'Dagger Marches', motto:'Marked for Removal', capital:'Daggerpoint',
    leader:'Margrave of the Dagger', currency:'dagger', animal:'shrike', demonym:'Obelan',
    flag:{p:'saltire', c:['#2B2B2B','#C8102E','#E8E4D8'], e:'star', ec:'#E8E4D8'},
    pop:6.5, wave:2,
    s:[30,46,32,44,38,50,48,68,30,46,40,70,44,78,46,48,36,14,40,50],
    pol:['conscription','fortifications','legalDuelling','reservists'],
    fx:['in old manuscripts the obelus marks a doubtful passage; the Marches mark doubtful neighbours the same way','the border is defended by a line of daggers, printed very large','every adult keeps a dagger and a footnote explaining it'],
    home:'inland', hawk:0.5, room:1.3,
    sport:'fencing', dish:'skewered lamb', faith:'the Doubtful Passage', lang:'Obelan',
    voice:{sign:'The Margrave of the Dagger, Daggerpoint', open:'Your letter has been read. Two passages have been marked with a dagger for further suspicion.',
     lines:['The Marches are small and well armed, in that order of importance.','Obelus doubts you, but politely.','Visitors are welcome, but will be searched for footnotes.']},
    cities:{names:['Spurmark'], cap:['fortress','barracks','wall'], extra:[['barracks']]}},

   {id:'npc-forbidden-deckle', name:'Deckle', on:'The Deckle Edge', pretitle:'Rough-Edged Free State', motto:'Handmade, Unevenly', capital:'Feather Edge',
    leader:'Papermaker Elect', currency:'sheet', animal:'water vole', demonym:'Deckler',
    flag:{p:'plain', c:['#E8E4D8','#8C6A3A','#8C6A3A'], e:'tree', ec:'#8C6A3A'},
    pop:4.2, wave:2,
    s:[70,50,64,48,66,60,60,66,18,80,30,36,72,12,18,42,74,52,44,66],
    pol:['organicFarming','rightToRepair','plasticBagBan','artisanProtection'],
    fx:['the coastline has never been trimmed and nobody intends to trim it','every document is written on paper made that morning, still slightly damp','the Free State’s borders are deliberately uneven, as a sign of quality'],
    home:'coast', hawk:0.06, room:1.6,
    sport:'paper boat racing', dish:'rag-and-bone broth', faith:'the Wet Mould', lang:'Deckler',
    voice:{sign:'The Papermaker Elect, Feather Edge', open:'Your letter is answered on our best paper. Forgive the edges; they are the point.',
     lines:['The Free State is small, rough round the edges and proud of both.','Deckle makes things by hand, including decisions, which is why they are slow.','If you visit, do not tear anything straight. It is considered vulgar.']},
    cities:{names:['Pulpmill'], cap:['harbour','sawmill','market'], extra:[['sawmill']]}},

   {id:'npc-forbidden-trapstreet', name:'Trap Street', pretitle:'Fictitious Borough', motto:'Does Not Exist, Officially', capital:'Copyright Lane',
    leader:'Borough Alderman', currency:'token', animal:'house sparrow', demonym:'Trap Streeter',
    flag:{p:'band', c:['#4A4A4A','#F2C230','#4A4A4A'], e:'none', ec:'#F2C230'},
    pop:0.9, wave:2,
    s:[64,52,60,50,54,56,54,60,34,56,20,40,64,6,38,30,58,30,46,92],
    pol:['dataPrivacy','lobbying','namingRights'],
    fx:['the borough was drawn onto a map to catch copiers, and then people moved in','it appears on every stolen map and on no honest one','residents are not counted in any census, which they consider a perk'],
    home:'coast', hawk:0.02, room:1.7,
    sport:'hide and seek', dish:'the pie that is not on the menu', faith:'the Cartographer’s Little Joke', lang:'Trap Street',
    voice:{sign:'The Borough Alderman, Copyright Lane', open:'Your letter reached us, which means you copied your map from somebody. We will say nothing.',
     lines:['The Borough does not exist, but it is glad to hear from you.','Trap Street is one street long. It is a very good street.','If you can find us, you are welcome. Most people cannot.']},
    cities:{names:['Lane End'], cap:['market','housing'], extra:[['housing']]}},

   {id:'npc-forbidden-lacuna', name:'Lacuna', pretitle:'Missing Province', motto:'Text Lost Here', capital:'Gapford',
    leader:'Keeper of the Gap', currency:'blank', animal:'grey seal', demonym:'Lacunan',
    flag:{p:'centre', c:['#E8E4D8','#2B2B2B','#E8E4D8'], e:'none', ec:'#2B2B2B'},
    pop:2.0, wave:2,
    s:[62,44,54,44,60,56,52,66,18,84,46,50,62,8,22,34,64,38,38,90],
    pol:['wildlife','whalingBan','noiseLimits'],
    fx:['most of the island’s history is missing, and the islanders fill the gap with whatever is most flattering','the constitution has a hole in the middle where the rain got in','the national anthem has a verse nobody knows, and everyone falls silent for it'],
    home:'isle', hawk:0.03, room:1.7,
    sport:'filling in the blanks', dish:'soup with something missing', faith:'the Lost Passage', lang:'Lacunan',
    voice:{sign:'The Keeper of the Gap, Gapford', open:'Your letter arrived. Part of it did not, and we have guessed at that part generously.',
     lines:['The Province … your proposal … with great …','Lacuna is small. What remains of it is lovely.','If you visit, bring the bit you think is missing. We will compare.']},
    cities:{names:['Lost Leaf'], cap:['harbour','library'], extra:[['harbour']]}},

   {id:'npc-forbidden-watermark', name:'Watermark', on:'Watermark', pretitle:'Translucent Isles', motto:'Hold Us to the Light', capital:'Glimmerton',
    leader:'the High Mould', currency:'pale', animal:'moon jellyfish', demonym:'Watermarker',
    flag:{p:'tri-h', c:['#57A6DE','#E8E4D8','#57A6DE'], e:'crescent', ec:'#57A6DE'},
    pop:5.5, wave:2,
    s:[68,58,64,60,60,66,62,68,16,76,34,42,68,12,16,46,62,72,54,74],
    pol:['navalFleet','fishingQuotas','universalHealth','fourDay'],
    fx:['the isles can only be seen properly when held up to the light, which is why they are rarely invaded','every banknote carries a faint picture of the island it was printed on','the government is legitimate only when the sun is behind it'],
    home:'isle', hawk:0.05, room:1.65,
    sport:'night swimming', dish:'clear fish broth', faith:'the Faint Impression', lang:'Watermarker',
    voice:{sign:'The High Mould, Glimmerton', open:'Your letter was held up to the light and found to be genuine.',
     lines:['The Isles thank you faintly, but sincerely.','Watermark is hard to see and easy to trust.','If you visit, come at noon. In the evening we are mostly sea.']},
    cities:{names:['Laid Lines'], cap:['harbour','market','hospital'], extra:[['harbour','farm']]}},

   {id:'npc-forbidden-kerning', name:'Kerning', pretitle:'Closely Spaced Principality', motto:'Mind the Gap', capital:'Tight Fit',
    leader:'the Princess Regent', currency:'em', animal:'penguin', demonym:'Kernish',
    flag:{p:'pale', c:['#2B2B2B','#E8E4D8','#2B2B2B'], e:'diamond', ec:'#C8102E'},
    pop:3.3, wave:2,
    s:[58,62,52,62,50,64,66,70,16,58,22,58,58,16,20,44,70,56,60,68],
    pol:['heightLimit','twentyZones','carFree'],
    fx:['the houses are built so close together that the streets are a matter of opinion','every pair of neighbours has its spacing adjusted by hand, once a year','a citizen who stands too far from the next is gently moved closer'],
    home:'coast', hawk:0.08, room:1.6,
    sport:'close dancing', dish:'pastries packed edge to edge', faith:'the Optical Space', lang:'Kernish',
    voice:{sign:'The Princess Regent, Tight Fit', open:'Your letter arrived. The spacing between your words has been corrected; it reads much better now.',
     lines:['The Principality is very small and very evenly spaced.','Kerning gets on with its neighbours by keeping exactly the right distance.','If you visit, stand a little closer. No, closer.']},
    cities:{names:['Ligature'], cap:['harbour','market','theatre'], extra:[['market']]}}
  ]};
/*FRX_END*/
const REGIONS=[REGION_MER].concat(REGIONS_EXTRA);
const REG_BY_ID=Object.fromEntries(REGIONS.concat([REGION_FR]).map(r=>[r.id,r]));
/* the region a newcomer who has chosen none starts in, and the first in the founding lists (the owner, 15 Nov 2026:
   the Sunken Kingdoms rather than the crowded Meridian Reach; 17 Nov the Saffron Coast; 19 Nov Greywater); Meridian on
   local test hosts, where the browser suites expect it, and wherever there is no location (the map bake) */
const FIRST_REG=(()=>{try{if(REG_BY_ID.greywater&&!/^(127\.0\.0\.1|localhost)$/.test(location.hostname))return 'greywater';}catch(e){}return 'meridian';})();
/* In the Forbidden Reach (docs/forbidden-reach.md; part 0, PR 6): this tab is signed in as the holder's test account
   (src/shim.js sets the key when they enter, and signs the token in on a second Firebase app) and plays the test nation
   in the Reach. Its own copy of the nation, and the account it belongs to, are under keys of their own (the suffix
   below, which the adapter uses too), so the player's real nation in this browser is never read or written from here.
   Never at the same time as observing a region or a player's view, which are an admin's read-only tabs of the real
   world. The region is REGION_FR, which is in no list: so this tab's home region is the Reach and nothing else is. */
const FR_IN=(()=>{try{return sessionStorage.getItem('edictum.fr')==='1'&&!sessionStorage.getItem('edictum.observe')&&!sessionStorage.getItem('edictum.pview');}catch(e){return false;}})();
const LS_SUF=FR_IN?'.fr':'';
/* A test session wears its own colour, frame and watermark (data-fr; the styles above, part 0 PR 7), and lands on the
   page this side of the swap was left on: the hash is put back before anything reads it, so the page the player was on
   in their own nation is where they come home to, whatever page they were on in the Reach. Each side keeps its own,
   for this tab alone, and it is used once (frSwapKeep writes it as the switch is pressed). */
if(FR_IN)try{document.documentElement.setAttribute('data-fr','1');}catch(e){}
(()=>{try{const k='edictum.view.'+(FR_IN?'fr':'real'),v=sessionStorage.getItem(k);
  if(v===null)return;
  sessionStorage.removeItem(k);
  if(/^[\w/%.-]{1,120}$/.test(v)&&(location.hash||'').slice(1)!==v)history.replaceState(null,'','#'+v);}catch(e){}})();
/* the name the Ministry proposes for the test nation: the player's own, kept by src/shim.js when they entered */
function frDraftName(){try{const n=sessionStorage.getItem('edictum.fr.name');return typeof n==='string'?n.trim().slice(0,80):'';}catch(e){return '';}}
/* the region this browser's nation lives in (only its reg is read here; a nation saved before regions has none and
   lives in Meridian), or the one chosen for founding, or FIRST_REG; in the Forbidden Reach, the Reach itself */
const HOME_REG=FR_IN?REGION_FR:(()=>{let id='meridian';try{const raw=localStorage.getItem('statehood.nation.v1'+LS_SUF),d=raw&&JSON.parse(raw);
  if(d&&typeof d==='object'&&d.name){if(typeof d.reg==='string'&&REG_BY_ID[d.reg])id=d.reg;}
  else{let r=localStorage.getItem('statehood.region');
    /* a recruiting link names the recruiter's region (section "recruiting"): the visitor starts there, beside them */
    if(!r)try{const u=new URL(location.href),o=JSON.parse(localStorage.getItem('edictum.recruitBy.v1')||'null');r=(u.searchParams.has('recruit')&&u.searchParams.get('rg'))||(o&&typeof o.g==='string'&&o.g)||'';}catch(e){r='';}
    id=r&&REG_BY_ID[r]?r:FIRST_REG;}}catch(e){}return REG_BY_ID[id];})();
/* Observer mode: this tab shows the region OBS names, read-only, as if the reader lived there. An admin observes any
   region from the admin portal or the World page; a player visits one from the World page (22 Nov 2026: "allow players
   to visit other regions, not to move but to observe like an admin can"), and sees what any player may read there:
   no region chat, alliance channel, classified file or admin tool (those stay the admin's, obsStaff). The key lives in
   this tab's sessionStorage (set by obsEnter, cleared by obsExit). While it is set the reader's own nation is never
   read, normalised, committed or saved here: S.nation is a stand-in with no land (obsNation), and every save path
   returns early. connect() sends a tab with no sign-in back to its own nation. The reader's own region is never
   observed: the game there is theirs to play. OBS_KEY+'.adm' notes that an admin opened it, so the page says
   Observing rather than Visiting before the sign-in is confirmed (obsWord). */
const OBS_KEY='edictum.observe';
const OBS=(()=>{try{const r=sessionStorage.getItem(OBS_KEY);if(r&&REG_BY_ID[r]&&r!==HOME_REG.id)return r;if(r)sessionStorage.removeItem(OBS_KEY);}catch(e){}return '';})();
const OBS_ADM=!!OBS&&(()=>{try{return sessionStorage.getItem(OBS_KEY+'.adm')==='1';}catch(e){return false;}})();
/* an admin observing (everything a player there sees, and the staff's view besides), or a player visiting */
function obsStaff(){return !!OBS&&!!S.isOwner;}
function obsWord(lower){const w=(S.obsOn?!!S.isOwner:OBS_ADM)?'Observing':'Visiting';return lower?w.toLowerCase():w;}
/* Player view (admins only): this tab shows one player's game as they see it, their nation, pages and settings, and
   nothing in it can be done. sessionStorage PV_KEY holds "<uid>|<region>" (pvEnter, pvExit). S.uid is that player, so
   every "me" is theirs; S.mode is readonly, every save path returns early (as for OBS) and the adapter refuses every
   write and call but the Assembly's read-only state. Never at the same time as OBS. With "|l" after the region (look) it
   is a mentor's, ambassador's or staff member's look at a nation its player allowed (LOOK; 2027-01-11-observe.js,
   docs/observe.md): the server is asked first, no staff tool shows, and some pages stay closed. */
const PV_KEY='edictum.pview';
const PV=OBS?null:(()=>{try{const r=sessionStorage.getItem(PV_KEY),m=r&&/^([\w-]{1,128})\|([a-z0-9-]{1,40})(\|l)?$/.exec(r);if(m&&REG_BY_ID[m[2]])return {uid:m[1],reg:m[2],look:!!m[3]};if(r)sessionStorage.removeItem(PV_KEY);}catch(e){}return null;})();
const LOOK=!!(PV&&PV.look);
const REG=OBS?REG_BY_ID[OBS]:PV?REG_BY_ID[PV.reg]:HOME_REG;
/* A lazy region's details (scripts/split-regions.mjs; docs/game-source.md, "Lazy regions"). In the built game every
   region but Meridian Reach carries only what every page shows of it (lz: the name, summary, climate and computer
   nations' names, nn); the page loader adds this region's own file before the game (build.py,
   '@regx'), which leaves the rest in window.__edictum.regx, and it is merged in here, before anything reads the
   region's lands or computer nations. Should the loader have foreseen another region (it reads the same keys, so only
   if they changed in between), the file is fetched here, at once. Without it the page cannot be played, and says so.
   The World page loads another lazy region's file when it opens that region (regxLoad), and draws it again.
   REGX_AT: the first 27 regions, those of before 19 Dec 2026, left the Moon its landmarks (spLandmarks). */
const REGX_URLS=/*REGX_URLS*/{},REGX_AT=27;
function regxMerge(R,d){
  if(!d||!Array.isArray(d.npcs)||!Array.isArray(d.lands))return false;
  Object.assign(R,d);delete R.lz;delete R.nn;delete R.lzErr;return true;
}
const regxHeld=id=>{try{const E=window.__edictum;return E&&E.regx&&E.regx[id]||null;}catch(e){return null;}};
function regxFill(R){
  if(!R||!R.lz)return R;
  let d=regxHeld(R.id);
  if(!d&&REGX_URLS[R.id])try{const x=new XMLHttpRequest();x.open('GET',REGX_URLS[R.id],false);x.send();
    if(x.status===200){const t=x.responseText;d=JSON.parse(t.slice(t.indexOf(']=')+2,t.lastIndexOf(';')));}}catch(e){d=null;}
  if(!regxMerge(R,d)){try{window.__edictum.bootError();}catch(e){}throw new Error('the details of '+R.name+' could not be loaded');}
  return R;
}
regxFill(REG);
/* another lazy region's details, for a page that shows them (the World page): a promise of the region, whole. A failed
   load is tried again only 20 seconds on, so a page drawn again meanwhile does not ask over and over. */
function regxLoad(R){
  if(!R||!R.lz)return Promise.resolve(R);
  if(R.lzP)return R.lzP;
  if(Date.now()-(R.lzErr||0)<2e4)return Promise.reject(new Error('the details of '+R.name+' could not be loaded'));
  return R.lzP=new Promise((ok,no)=>{
    const end=()=>{delete R.lzP;if(regxMerge(R,regxHeld(R.id)))ok(R);else{R.lzErr=Date.now();no(new Error('the details of '+R.name+' could not be loaded'));}};
    if(regxHeld(R.id)||!REGX_URLS[R.id])return end();
    try{const s=document.createElement('script');s.src=REGX_URLS[R.id];s.async=true;s.onload=s.onerror=end;document.head.appendChild(s);}catch(e){end();}
  });
}
/* every region's computer nations in brief: id, name, motto and flag. What the Moon's landmarks and Par Pari's flags
   show of nations whose region this page is not in, from one file of its own (REGN_URL, scripts/split-regions.mjs),
   fetched the first time either asks. regnOf(R) is a region's list, or null until the file is in; the page is then
   drawn again. A failed load is tried again only 20 seconds on. */
const REGN_URL=/*REGN_URL*/'',REGN={d:null,p:null,err:0};
function regnLoad(){
  if(REGN.d||REGN.p||!REGN_URL||Date.now()-REGN.err<2e4)return;
  REGN.p=new Promise(ok=>{
    const end=()=>{let d=null;try{d=window.__edictum.regn;}catch(e){}REGN.p=null;if(d)REGN.d=d;else REGN.err=Date.now();ok();if(d)try{render();}catch(e){}};
    try{const s=document.createElement('script');s.src=REGN_URL;s.async=true;s.onload=s.onerror=end;document.head.appendChild(s);}catch(e){end();}
  });
}
function regnOf(R){
  if(R.id==='meridian')return NPCS_MER;if(!R.lz)return R.npcs||[];
  if(!REGN.d){regnLoad();return null;}
  return (REGN.d[R.id]||[]).map(([id,name,motto,flag])=>({id,name,motto,flag}));
}
/* the names of a region's computer nations, whole or not yet loaded */
const regNpcNames=R=>R.id==='meridian'?NPCS_MER.map(x=>x.name):Array.isArray(R.npcs)?R.npcs.map(x=>x.name):R.nn||[];
const REG_MER=REG.id==='meridian';
/* Each region's charted grid is sized so that its land (geo.land of the grid) comes to about REGION_LAND hexes:
   room for REGION_CAP (250) player nations of some 120 hexes each beside the computer nations, or for its own
   cap where it has one (Terra: 300), with land to match. Charted grids keep the original 226 × 142 proportions
   and are never smaller; Meridian's charted heart stays in the north-west corner. The frontier below adds about
   a third as much land again, room for some 60 to 90 more nations, and leans east or south as the region draws
   it, so the grid a page builds is wider or taller than those proportions. More players still are met by adding
   regions, not by growing these. */
const REGION_LAND=30000,MAP_ASPECT=226/142;
/* ── the frontier ──
   Beyond the charted map lies new land, to the east and south: the grid is FRONT_GROW times the area it was,
   the charted map keeps the north-west of it hex for hex, and the rest is generated afresh (embedFrontier).
   Every region draws its own frontier from its name — how far it grows each way, how many new lands, how large
   and how broken up — so no two are alike. A region with no frontier list of names does not grow at all. */
const FRONT_GROW=1.42;
/* ── the Southern Reaches (4 December 2026) ──
   The second growth: new land below the map, never beside it. A hex's number is its row times the width of a row
   plus its column, so rows added at the bottom leave every hex already on the map with the number it had, and the
   map as it was (the frontier's grid, fc × fr) is exactly the first fr × fc hexes of the map as it is now. Nothing a
   player holds is moved or numbered anew; the frontier widened the rows, and every record had to be moved (19 Nov
   2026). Each region draws from its name about SOUTH_LAND hexes of new land, in a few large lands, SOUTH_GAP rows
   of open sea below the old map's last row, so no landmass of the old map grows or joins another. The rows it adds
   come from the land it wants: about SOUTH_FILL of the new rows' hexes are land, and the map's own bottom margin. */
const SOUTH_LAND=20000,SOUTH_GAP=6,SOUTH_FILL=0.42,SOUTH_EDGE=9;
function southLand(R){return Math.round(SOUTH_LAND*(0.95+0.1*((hash(R.id+':south:l')%1000)/1000)));}
/* A region's grids: the charted map (oc × or), the grid every region had before the frontier; the frontier's grid
   (cols × fr), the one its players lived on until the Southern Reaches; and the grid it has now (cols × rows), the
   same width with rows added below. Any region's, not only this page's: a record of another region is read on this
   page too (the admins' scan of every region checks its seals, refCell). A lazy region seen from elsewhere has no lists
   of names here, but says whether it has a frontier and Southern Reaches (lz: 1 both, 2 neither; scripts/split-regions.mjs). */
function regGrid(R){
  const land=Math.max(0.2,Number(R.geo&&R.geo.land)||0.4),want=REGION_LAND*(Number(R.cap)>0?R.cap/250:1),c=Math.round(Math.sqrt(Math.max(226*142,want/land)*MAP_ASPECT));
  const oc=Math.max(226,c),or=Math.max(142,Math.round(c/MAP_ASPECT));
  let cols=oc,fr=or;
  if(R.lz===1||Array.isArray(R.frontier)&&R.frontier.length){const kc=Math.sqrt(FRONT_GROW)*(0.86+0.28*((hash(R.id+':front:g')%1000)/1000));cols=Math.round(oc*kc);fr=Math.round(or*FRONT_GROW/kc);}
  const rows=R.lz===1||Array.isArray(R.south)&&R.south.length?fr+SOUTH_GAP+SOUTH_EDGE+Math.round(southLand(R)/(cols*SOUTH_FILL)):fr;
  return {oc,or,cols,fr,rows};
}
const {oc:CHART_COLS,or:CHART_ROWS,cols:MAP_COLS,fr:FRONT_ROWS,rows:MAP_ROWS}=regGrid(REG);
/* the hexes of the map as it was before the Southern Reaches: every hex numbered below this is on the old map */
const FRONT_N=MAP_COLS*FRONT_ROWS;
/* biome noise offsets and thresholds: Meridian keeps the original ones exactly */
const BIO=(()=>{if(REG_MER)return {ox:LEG.ox,oy:LEG.oy,s:'',wc:0.62,wa:0.8,dt:18,dd:0.45,fo:0.55,fh:0.56};
  const g=REG.geo;return {ox:0,oy:0,s:':'+REG.id,wc:0.62-0.12*g.wet,wa:0.8-0.15*g.wet,dt:18+6*g.wet,dd:0.45+0.15*g.wet,fo:0.70-0.3*g.forest,fh:0.71-0.3*g.forest};})();
function regLat0(row){if(REG_MER)return 62-(row-LEG.oy)*0.4;const [a,b]=REG.geo.lat;return a-(a-b)*row/(CHART_ROWS-1);}
/* the Southern Reaches (4 Dec 2026): the old map's rows keep their latitude; the rows below run on from its last row to
   at most 80° (Meridian's would have reached 96° S) */
function regLat(row){if(row<FRONT_ROWS||MAP_ROWS<=FRONT_ROWS)return regLat0(row);const a=regLat0(FRONT_ROWS-1),z=Math.max(-80,Math.min(80,regLat0(MAP_ROWS-1)));return a+(z-a)*(row-FRONT_ROWS+1)/(MAP_ROWS-FRONT_ROWS);}
/* a stable key for per-hex randomness: the original index for Meridian’s charted hexes */
function cellKey(i){return MAP.leg&&MAP.leg[i]>=0?MAP.leg[i]:REG.id+':'+(MAP.chart&&MAP.chart[i]>=0?MAP.chart[i]:i);}
function regName(id){const r=REG_BY_ID[id];return r?r.name:'a distant region';}
function regThe(id){const r=REG_BY_ID[id];return r?r.the:'a distant region';}

/* hex geometry for a grid of COLS × ROWS */
function genGeom(COLS,ROWS){
  const N=COLS*ROWS,W=HEX_W*COLS+HEX_W/2,H=1.5*HEX_R*(ROWS-1)+2*HEX_R;
  const cx=new Float32Array(N),cy=new Float32Array(N),nbr=new Int32Array(N*6).fill(-1);
  const DE=[[1,0],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1]],DO=[[1,0],[1,1],[0,1],[-1,0],[0,-1],[1,-1]];
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const i=r*COLS+c;cx[i]=HEX_W*(c+0.5*(r&1))+HEX_W/2;cy[i]=1.5*HEX_R*r+HEX_R;
    const D=(r&1)?DO:DE;
    for(let d=0;d<6;d++){const nc=c+D[d][0],nr=r+D[d][1];if(nc>=0&&nc<COLS&&nr>=0&&nr<ROWS)nbr[i*6+d]=nr*COLS+nc;}
  }
  return {COLS,ROWS,N,W,H,cx,cy,nbr};
}
/* terrain for a region: landmass cores blended with noise, an edge falloff and island scatter;
   mask.f(i) pushes a hex towards open sea: 5 or more always, less by a noisy amount (keeps Meridian’s charted heart apart) */
/* Terra's continents: the land of a familiar world at 5° a cell, from 80°N (top) to 55°S, 180°W to 180°E */
const EARTH_LAND=['.................#######.#######......####.............###..............',
  '...........##########.##########.......##.....##..#################.....',
  '....################.....#######........################################',
  '..######################..##...##.....##################################',
  '...##############...####..##.........#.#############################....',
  '.........###############..........##..############################.##...',
  '..........###############.........##############################........',
  '...........#############...........############################.#.......',
  '...........###########............###.########################..........',
  '............#########.............####...###################.###........',
  '.............#######..............########.#################............',
  '.............####................##############.############............',
  '..............###..##............##########.####..########..............',
  '...............####..###.........#############.....##..###..#...........',
  '..................#..............#############.....#....##..#...........',
  '....................####.........#############..........#...............',
  '....................######............######...........##.###...........',
  '....................#########.........######............###...####......',
  '....................#########.........######.............##.....##......',
  '.....................########..........#####.#................##........',
  '.....................#######..........######.#...............####.......',
  '......................######...........####..#.............#######......',
  '......................####.............####................########.....',
  '......................####..............##.................#######.....#',
  '.....................####......................................###....##',
  '.....................##..........................................#...##.',
  '.....................##.................................................',
  '......................#.................................................'];
function genTerrain(G,g,seed,mask){
  const {N,W,H,cx,cy,nbr}=G,S0=hash('terrain:'+seed)%9973+3;
  const lat=(x,y,o)=>{let h=(x*374761393+y*668265263+o*982451653)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296;};
  const sm=t=>t*t*(3-2*t);
  const vn=(x,y,o)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=sm(x-ix),fy=sm(y-iy),a=lat(ix,iy,o),b=lat(ix+1,iy,o),c=lat(ix,iy+1,o),d=lat(ix+1,iy+1,o);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;};
  const fbm=(x,y,s)=>{let v=0,amp=1,tot=0,f=1;for(let o=0;o<5;o++){v+=amp*vn(x*f+s*17.3,y*f+s*9.1,o+s*5);tot+=amp;amp*=0.5;f*=2.03;}return v/tot;};
  const ASP=W/H,cores=[];
  /* earth style (Terra): each continent is a chain of overlapping cores along a bent line, so the land comes out
     long and ragged instead of round */
  if(g.style!=='earth')for(let t=1;cores.length<g.cores&&t<6000;t++){const x=0.07+0.86*lat(t,S0,11),y=0.1+0.8*lat(S0,t,13),r=g.big&&cores.length<g.big[0]?g.big[1]*(0.85+0.3*lat(t,t+S0,17)):g.size*(0.6+0.8*lat(t,t+S0,17));if(mask&&mask.box&&x>mask.box[0]&&x<mask.box[2]&&y>mask.box[1]&&y<mask.box[3])continue;if(cores.every(c=>Math.hypot((c.x-x)*ASP,c.y-y)>c.r+r+0.02))cores.push({x,y,r});}
  const h=new Float32Array(N),isl=0.7+1.4*g.isles,iT=0.66-0.08*g.isles;
  for(let i=0;i<N;i++){
    const nx=cx[i]/W,ny=cy[i]/H;
    const wa=g.style==='earth'?0.04:0.08,wx=nx+wa*(fbm(nx*5.85,ny*3.9,4+S0)-0.5),wy=ny+wa*(fbm(nx*5.85+2,ny*3.9+7,5+S0)-0.5);
    let b=0;for(const c of cores){const d=Math.hypot((wx-c.x)*ASP,wy-c.y)/c.r;b=Math.max(b,Math.exp(-d*d*1.6));}
    const ex=Math.abs(nx-0.5)*2,ey=Math.abs(ny-0.5)*2;
    h[i]=0.62*b+0.38*fbm(nx*13,ny*7.8,1+S0)-0.5*Math.pow(Math.max(ex,ey*0.97),8)+isl*Math.max(0,fbm(nx*24,ny*14.4,9+S0)-iT);
    if(g.style==='earth'){const fx=wx*72-0.5,fy=wy*28-0.5,ix=Math.floor(fx),iy=Math.floor(fy),L=(x,y)=>EARTH_LAND[Math.max(0,Math.min(27,y))][((x%72)+72)%72]==='#'?1:0,tx=fx-ix,ty=fy-iy;
      const m=(L(ix,iy)*(1-tx)+L(ix+1,iy)*tx)*(1-ty)+(L(ix,iy+1)*(1-tx)+L(ix+1,iy+1)*tx)*ty;h[i]=0.6*m+0.4*fbm(nx*16,ny*9.6,1+S0)+0.14*fbm(nx*40,ny*24,3+S0);}
    if(mask&&mask.f){const p=mask.f(i);h[i]-=p>=5?p:p*(0.3+1.4*fbm(nx*10,ny*6,21+S0));}
  }
  const ok=mask&&mask.f?Array.from(h).filter((v,i)=>mask.f(i)<5):Array.from(h);
  const sorted=ok.sort((a,b)=>a-b),th=sorted[Math.floor(sorted.length*(1-g.land))];
  /* mountains and hills are the highest share of the land, more of both with more relief */
  /* earth style: mountains and hills follow ridges across the land rather than its highest middle */
  const e=g.style==='earth'?h.map((v,i)=>{const nx=cx[i]/W,ny=cy[i]/H,rg=1-Math.abs(2*fbm(nx*8.5,ny*5.3,27+S0)-1);return v*0.35+rg*rg;}):h;
  const lands=[];for(let i=0;i<N;i++)if(h[i]>th)lands.push(e[i]);lands.sort((a,b)=>a-b);
  const q=f=>lands[Math.min(lands.length-1,Math.max(0,Math.floor(lands.length*f)))],mT=q(1-(0.03+0.2*g.relief)),hT=q(1-(0.13+0.4*g.relief));
  const T=new Uint8Array(N);
  for(let i=0;i<N;i++)if(h[i]>th)T[i]=e[i]>=mT?4:e[i]>=hT?3:2;
  let front=[];const dw=new Int8Array(N).fill(-1);
  for(let i=0;i<N;i++)if(T[i]>=2){dw[i]=0;front.push(i);}
  for(let step=1;step<=2;step++){const nx=[];for(const i of front)for(let d=0;d<6;d++){const j=nbr[i*6+d];if(j>=0&&dw[j]<0){dw[j]=step;T[j]=1;nx.push(j);}}front=nx;}
  return T;
}
/* landmasses (largest first, named from a list), distance to the coast. split: on a map with the Southern Reaches, the
   number of the old map's hexes (FRONT_N): its landmasses come first, in the order they always had (largest first),
   and the new lands after them, so a landmass keeps its place in the list */
function genComps(G,T,nameOf,split){
  const {N,nbr}=G,compRaw=new Int32Array(N).fill(-1),raw=[];
  for(let i=0;i<N;i++){
    if(T[i]<2||compRaw[i]>=0)continue;
    const id=raw.length,cells=[i];compRaw[i]=id;
    for(let q=0;q<cells.length;q++){const a=cells[q];for(let d=0;d<6;d++){const j=nbr[a*6+d];if(j>=0&&T[j]>=2&&compRaw[j]<0){compRaw[j]=id;cells.push(j);}}}
    raw.push({cells,size:cells.length});
  }
  const late=k=>split>0&&raw[k].cells[0]>=split?1:0;
  const order=raw.map((c,k)=>k).sort((a,b)=>late(a)-late(b)||raw[b].size-raw[a].size||raw[a].cells[0]-raw[b].cells[0]);
  const remap=new Int32Array(raw.length);order.forEach((k,rank)=>{remap[k]=rank;});
  const comps=order.map(k=>({cells:raw[k].cells,size:raw[k].size,name:''}));nameOf(comps);
  const comp=new Int32Array(N).fill(-1);for(let i=0;i<N;i++)if(compRaw[i]>=0)comp[i]=remap[compRaw[i]];
  const coast=new Int16Array(N).fill(-1);let front=[];
  for(let i=0;i<N;i++){if(T[i]<2)continue;for(let d=0;d<6;d++){const j=nbr[i*6+d];if(j<0||T[j]<2){coast[i]=0;front.push(i);break;}}}
  for(let q=0;q<front.length;q++){const a=front[q];for(let d=0;d<6;d++){const j=nbr[a*6+d];if(j>=0&&T[j]>=2&&coast[j]<0){coast[j]=coast[a]+1;front.push(j);}}}
  return {comp,comps,coast};
}
/* capitals for a region’s computer nations: the largest inland on the largest landmass, island nations
   on islands of their own, the rest as far apart as possible */
function placeNpcs(G,T,C,npcs){
  const {N,cx,cy}=G,{comp,comps,coast}=C,out={},chosen=[];
  const d2=(a,b)=>{const dx=cx[a]-cx[b],dy=cy[a]-cy[b];return dx*dx+dy*dy;};
  const wob=i=>0.85+0.3*((hash('npcpos:'+i)%1000)/1000);
  const pick=pool=>{if(!pool.length)return -1;if(!chosen.length)return pool.reduce((b,i)=>coast[i]>coast[b]?i:b,pool[0]);let best=pool[0],bs=-1;for(const i of pool){let m=Infinity;for(const x of chosen){const v=d2(x,i);if(v<m)m=v;}const sc=m*wob(i);if(sc>bs){bs=sc;best=i;}}return best;};
  const land=f=>{const o=[];for(let i=0;i<N;i++)if(T[i]>=2&&f(i))o.push(i);return o;};
  const usedIsle=new Set(),near=[];
  /* how far apart two capitals stand: 9 hexes, more for a nation with land of its own (land) so it has room for it */
  const R=x=>x.land?Math.sqrt(x.land/3):2,sep=(a,b)=>a.land||b.land?Math.max(9,R(a)+R(b)+2):9;
  /* a nation that builds bridges (bridges, the Reach) stands on a strait, a great one within 4 hexes of one: land with
     land of another landmass across one or two water hexes. sd: how far each land hex is from one, over land */
  let sd=null;const straits=()=>{if(sd)return sd;const nb=G.nbr,other=(a,b)=>b>=0&&T[b]>=2&&comp[b]!==comp[a]&&comps[comp[b]].size>=12,q=[];sd=new Int16Array(N).fill(-1);
    for(let a=0;a<N;a++){if(T[a]<2)continue;let hit=false;
      for(let k=0;k<6&&!hit;k++){const w=nb[a*6+k];if(w<0||T[w]>=2)continue;for(let j=0;j<6&&!hit;j++){const x=nb[w*6+j];if(x<0)continue;if(T[x]>=2){hit=other(a,x);continue;}for(let i=0;i<6&&!hit;i++)hit=other(a,nb[x*6+i]);}}
      if(hit){sd[a]=0;q.push(a);}}
    for(let h=0;h<q.length;h++){const c=q[h];for(let k=0;k<6;k++){const b=nb[c*6+k];if(b>=0&&T[b]>=2&&sd[b]<0){sd[b]=sd[c]+1;q.push(b);}}}
    return sd;};
  /* a later wave stands where the land left by the ones before it allows, so theirs never move (wave, the Reach) */
  for(const x of npcs.slice().sort((a,b)=>(a.wave||1)-(b.wave||1)||b.pop-a.pop||(a.id<b.id?-1:1))){
    let pool=[];
    /* on: the landmass of that name (the Reach's nations named like one stand on it) */
    const named=x.on?comps.findIndex(c=>c.name===x.on):-1;
    if(named>=0){pool=land(i=>comp[i]===named&&(x.home==='inland'?coast[i]>=2:coast[i]<=1));if(!pool.length)pool=land(i=>comp[i]===named);}
    else if(x.home==='isle'){const need=Math.max(7,Math.round((4+5.5*Math.sqrt(x.pop))/2)),ok=k=>comps[k].size<=Math.max(420,need*6)&&!usedIsle.has(k);
      let isles=new Set(comps.map((c,k)=>k).filter(k=>ok(k)&&comps[k].size>=Math.max(16,need)));if(!isles.size)isles=new Set(comps.map((c,k)=>k).filter(k=>ok(k)&&comps[k].size>=16));
      pool=land(i=>isles.has(comp[i])&&coast[i]>=1);if(!pool.length)pool=land(i=>isles.has(comp[i]));}
    else if(x.home==='inland')pool=land(i=>coast[i]>=3&&comps[comp[i]].size>=Math.max(80,(x.land||0)*4));
    else if(x.home==='coast')pool=land(i=>coast[i]<=1&&comps[comp[i]].size>=Math.max(30,(x.land||0)*3));
    else pool=land(i=>coast[i]>=1&&comps[comp[i]].size>=30);
    if(!pool.length)pool=land(i=>comps[comp[i]].size>=20);
    if(x.bridges>0){const S=straits(),r=(x.land||0)>=150?4:0,by=pool.filter(i=>S[i]>=0&&S[i]<=r);if(by.length)pool=by;}
    const all=pool;pool=pool.filter(i=>chosen.every((c,k)=>Math.sqrt(d2(c,i))/HEX_W>=sep(x,near[k])));
    if(!pool.length)pool=named>=0?all.filter(i=>chosen.every(c=>c!==i)):land(i=>chosen.every(c=>c!==i));
    /* at: where a computer nation should stand, as a share of the map's width and height (Terra's four) */
    const c=Array.isArray(x.at)?pool.reduce((b,i)=>{const tx=x.at[0]*G.W,ty=x.at[1]*G.H,q=j=>(cx[j]-tx)**2+(cy[j]-ty)**2;return q(i)<q(b)?i:b;},pool[0]):pick(pool);out[x.id]=c;chosen.push(c);near.push(x);if(x.home==='isle')usedIsle.add(comp[c]);
  }
  return out;
}
function genChartMap(R){
  const G=genGeom(CHART_COLS,CHART_ROWS),T=genTerrain(G,R.geo,R.id);
  const C=genComps(G,T,comps=>{let k=0;for(const c of comps)if(c.size>=6&&k<R.lands.length)c.name=R.lands[k++];});
  const npcLoc=placeNpcs(G,T,C,R.npcs);
  return {...G,T,...C,npcLoc,leg:null,chart:null};
}
/* the map as it was before the Southern Reaches (the frontier's grid), for this page's region */
function genFrontMap(){return REG_MER?embedFrontier(REG,embedLegacy(legacyMap())):embedFrontier(REG,genChartMap(REG));}
/* this page's region's map, generated (when no baked entry serves) */
function genMap(){return embedSouth(REG,genFrontMap());}
/* Meridian: the original map, hex for hex, in the north-west; new lands to the east and south */
function embedLegacy(old){
  const G=genGeom(CHART_COLS,CHART_ROWS),{COLS,ROWS,N}=G,M=4,leg=new Int32Array(N).fill(-1);
  const inBox=(c,r,m)=>c>=LEG.ox-m&&c<LEG.ox+LEG.oc+m&&r>=LEG.oy-m&&r<LEG.oy+LEG.or+m;
  /* the new lands keep clear of the charted area: open sea close to it, then a margin that widens and narrows */
  const dist=new Float32Array(N);for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const i=r*COLS+c;if(inBox(c,r,0))leg[i]=(r-LEG.oy)*LEG.oc+(c-LEG.ox);
    dist[i]=Math.hypot(Math.max(LEG.ox-c,c-(LEG.ox+LEG.oc-1),0),0.87*Math.max(LEG.oy-r,r-(LEG.oy+LEG.or-1),0));}
  const bx=[(LEG.ox-10)/COLS,(LEG.oy-10)/ROWS,(LEG.ox+LEG.oc+10)/COLS,(LEG.oy+LEG.or+10)/ROWS];
  const outer=genTerrain(G,REGION_MER.geo,'meridian-outer',{box:bx,f:i=>dist[i]<M+2?9:Math.max(0,0.5*(1-(dist[i]-M-2)/14))});
  const T=new Uint8Array(N);
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const i=r*COLS+c;T[i]=leg[i]>=0?old.T[leg[i]]:inBox(c,r,M)?0:outer[i];}
  const C=genComps(G,T,comps=>{let k=0;const extra=REGION_MER.outer;for(const c of comps){const li=leg[c.cells[0]];if(li>=0){const oc=old.comp[li];c.name=oc>=0?old.comps[oc].name:'';}else if(c.size>=6&&k<extra.length)c.name=extra[k++];}});
  const npcLoc={};for(const id of Object.keys(old.npcLoc)){const li=old.npcLoc[id];npcLoc[id]=(Math.floor(li/LEG.oc)+LEG.oy)*COLS+(li%LEG.oc)+LEG.ox;}
  return {...G,T,...C,npcLoc,leg,chart:null};
}
/* The frontier: the charted map kept hex for hex in the north-west of a larger grid, with new land beyond it
   to the east and south. The charted hexes keep their column and row, so every saved nation crosses over with
   nothing moved (remapFront). The new land keeps M hexes of open sea between itself and the charted coast, and
   stays clear of the map's own edges as the charted maps do — the globe wraps east to west, and no land may
   touch across the seam. What the region draws from its name: how many new lands (cores), how large (size),
   how broken up (taper), and how much land in all (target), which no new land may take enough of to rival the
   region's own largest. chart[i] is the index hex i had on the charted map, or -1 for the new land. */
function embedFrontier(R,ch){
  if(MAP_COLS===CHART_COLS&&FRONT_ROWS===CHART_ROWS)return ch;
  const G=genGeom(MAP_COLS,FRONT_ROWS),{COLS,ROWS,N}=G,M=4,EDGE=9,oc=CHART_COLS,or=CHART_ROWS;
  const d=k=>(hash(R.id+':front:'+k)%1000)/1000;
  const chart=new Int32Array(N).fill(-1),leg=ch.leg?new Int32Array(N).fill(-1):null,dist=new Float32Array(N);
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const i=r*COLS+c;
    if(c<oc&&r<or){chart[i]=r*oc+c;if(leg)leg[i]=ch.leg[chart[i]];}
    dist[i]=Math.hypot(Math.max(c-oc+1,0),0.87*Math.max(r-or+1,0));}
  let charted=0;for(let i=0;i<ch.T.length;i++)if(ch.T[i]>=2)charted++;
  const biggest=ch.comps[0]?ch.comps[0].size:0,sea=!!R.frontierSea;
  const target=Math.round(charted*(sea?0.08+0.03*d('a'):0.24+0.13*d('a')));
  const isles=sea?1+0.4*d('i'):Math.min(1.25,0.15+0.85*R.geo.isles+0.45*d('n'));
  let cores=sea?0:(biggest<8000?2+Math.floor(3.5*d('c')):1+Math.floor(2.6*d('c')));
  let size=sea?R.geo.size:biggest<8000?0.08+0.07*d('s'):0.13+0.12*d('s');
  while(!sea&&cores<6&&target>0.55*biggest*cores){cores++;size*=0.82;}
  const taper=sea?12+Math.round(6*d('t')):7+Math.round(11*d('t'));
  const edge=i=>{const c=i%COLS,r=(i/COLS)|0,q=Math.min(c,COLS-1-c,r,ROWS-1-r);return q>=EDGE?0:0.75*(1-q/EDGE);};
  const f=i=>dist[i]<M+2?9:Math.max(edge(i),0.5*(1-(dist[i]-M-2)/taper));
  let ok=0;for(let i=0;i<N;i++)if(f(i)<5)ok++;
  const land=Math.max(0.06,Math.min(0.65,target/Math.max(1,ok)));
  const outer=genTerrain(G,{...R.geo,big:0,cores,size,isles,land},R.id+'-outer',{box:[-10/COLS,-10/ROWS,(oc+10)/COLS,(or+10)/ROWS],f});
  const T=new Uint8Array(N);
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const i=r*COLS+c;
    T[i]=chart[i]>=0?ch.T[chart[i]]:(c<oc+M&&r<or+M)?0:outer[i];}
  const C=genComps(G,T,comps=>{let k=0;const nm=R.frontier||[];for(const c of comps){const ci=chart[c.cells[0]];
    if(ci>=0){const o=ch.comp[ci];c.name=o>=0?ch.comps[o].name:'';}
    else if(c.size>=6&&k<nm.length)c.name=nm[k++];}});
  const npcLoc={};for(const id of Object.keys(ch.npcLoc)){const li=ch.npcLoc[id];npcLoc[id]=Math.floor(li/oc)*COLS+(li%oc);}
  return {...G,T,...C,npcLoc,leg,chart};
}
/* The Southern Reaches: the map as it was (F, the frontier's grid) kept hex for hex at the top of a taller grid of
   the same width, with new land below it. Nothing on the old map changes: its hexes keep their numbers, its terrain,
   its shallows and its landmasses (the new land starts SOUTH_GAP rows below the old map's last row, past the reach
   of any shallows), its computer nations their capitals. What the region draws from its name: how many large lands
   (cores, 2 or 3), how large, how broken up at their northern shore (taper), and how much land in all (southLand). */
function embedSouth(R,F){
  if(MAP_ROWS===FRONT_ROWS)return F;
  const G=genGeom(MAP_COLS,MAP_ROWS),{COLS,ROWS,N}=G,top=FRONT_ROWS+SOUTH_GAP,old=F.N;
  const d=k=>(hash(R.id+':south:'+k)%1000)/1000,target=southLand(R);
  const cores=2+Math.floor(1.99*d('c')),size=(0.15+0.05*d('s'))*(ROWS-top)/ROWS*2.2/Math.sqrt(cores),taper=5+Math.round(7*d('t'));
  const edge=i=>{const c=i%COLS,r=(i/COLS)|0,q=Math.min(c,COLS-1-c,ROWS-1-r);return q>=SOUTH_EDGE?0:0.75*(1-q/SOUTH_EDGE);};
  const f=i=>{const r=(i/COLS)|0;if(r<top)return 9;const q=r-top;return Math.max(edge(i),q<taper?0.5*(1-q/taper):0);};
  let ok=0;for(let i=old;i<N;i++)if(f(i)<5)ok++;
  const land=Math.max(0.06,Math.min(0.65,target/Math.max(1,ok)));
  const yt=(top+0.3*(ROWS-top))/ROWS;
  const outer=genTerrain(G,{...R.geo,big:0,cores,size,isles:Math.min(0.3,R.geo.isles),land},R.id+'-south',{box:[-1,-1,2,yt],f});
  const T=new Uint8Array(N);T.set(F.T);for(let i=old;i<N;i++)T[i]=outer[i];
  const C=genComps(G,T,comps=>{let k=0;const nm=R.south||[];for(const c of comps){const i0=c.cells[0];
    if(i0<old){const o=F.comp[i0];c.name=o>=0?F.comps[o].name:'';}
    else if(c.size>=6&&k<nm.length)c.name=nm[k++];}},old);
  const grow=a=>{if(!a)return null;const o=new Int32Array(N).fill(-1);o.set(a);return o;};
  return {...G,T,...C,npcLoc:Object.assign({},F.npcLoc),leg:grow(F.leg),chart:grow(F.chart)};
}
/* ── the baked maps ──
   Generating a region's map takes a tenth of a second on a fast computer and most of a second on a phone, on
   every page load. So build.py runs the generators above for every region (scripts/bake-maps.mjs) and serves
   what they made as long-cached files, one per region since 14 Dec 2026, that add to window.__edictum.maps; the page
   loads its own region's before this script runs (build.py, game_loader's '@map') and rebuilds its map from that in a
   few milliseconds. A region's entry: its c × r grid, t its land levels
   (mapLevels, in base64), x the hexes that differ from the shallows worked out from the land ([hex, terrain]
   pairs), h the terrain's checksum, n its landmass names in order of size and p its computer nations'
   capitals. The build decodes every entry with bakedMap and checks it against the generated map hex for hex;
   without an entry, or with a damaged one or one for another grid, the page generates the map as before. */
/* land levels (0 sea, 1 lowland, 2 hills, 3 mountains) hex by hex, each foretold from nine hexes before it:
   bit(k,b) codes the answer b to one yes/no question in context k (the build) or decodes it (the page) */
function mapLevels(L,nbr,bit){
  const q=new Int32Array(9),v=new Uint8Array(9),nb=(i,d)=>i<0?-1:nbr[i*6+d];
  for(let i=0;i<L.length;i++){
    q[0]=nb(i,3);q[1]=nb(i,4);q[2]=nb(i,5);q[3]=nb(q[0],3);q[4]=nb(q[1],3);q[5]=nb(q[1],5);q[6]=nb(q[2],0);q[7]=nb(q[1],4);q[8]=nb(q[2],5);
    let k=0;for(let j=0;j<9;j++){v[j]=q[j]<0?0:L[q[j]];k=k*2+(v[j]>0?1:0);}
    if(!bit(k,L[i]>0)){L[i]=0;continue;}
    k=0;for(let j=0;j<7;j++)k=k*3+Math.min(2,v[j]);
    if(!bit(512+k,L[i]>1)){L[i]=1;continue;}
    k=v[0]>=2?1:0;for(let j=0;j<7;j++)k=k*2+(v[j]>=3?1:0);
    L[i]=bit(2699+k,L[i]>2)?3:2;
  }
}
/* a baked entry's terrain: the levels through a binary range decoder, then the shallows as genTerrain makes them */
function mapUnpack(b,G){
  const {N,nbr}=G,s=atob(b.t),buf=new Uint8Array(s.length);for(let i=0;i<s.length;i++)buf[i]=s.charCodeAt(i);
  const P=new Uint16Array(4096).fill(1024),L=new Uint8Array(N);let pos=1,code=0,range=0xFFFFFFFF;
  for(let i=0;i<4;i++)code=(code*256+(buf[pos++]|0))>>>0;
  mapLevels(L,nbr,k=>{const p=P[k],bound=(range>>>11)*p;let v=0;if(code<bound){range=bound;P[k]=p+((2048-p)>>3);}else{code-=bound;range-=bound;P[k]=p-(p>>3);v=1;}
    while(range<16777216){range=range*256>>>0;code=(code*256+(buf[pos++]|0))>>>0;}return v;});
  const T=new Uint8Array(N);for(let i=0;i<N;i++)T[i]=L[i]?L[i]+1:0;
  let front=[];const dw=new Int8Array(N).fill(-1);
  for(let i=0;i<N;i++)if(T[i]>=2){dw[i]=0;front.push(i);}
  for(let step=1;step<=2;step++){const nx=[];for(const i of front)for(let d=0;d<6;d++){const j=nbr[i*6+d];if(j>=0&&dw[j]<0){dw[j]=step;T[j]=1;nx.push(j);}}front=nx;}
  for(let k=0;k+1<b.x.length;k+=2)T[b.x[k]]=b.x[k+1];
  return T;
}
/* a checksum of a terrain (h in a baked entry): a damaged entry is generated instead */
function mapSum(T){let h=2166136261;for(let i=0;i<T.length;i++)h=Math.imul(h^T[i],16777619);return h>>>0;}
/* this region's map from its baked entry, the same object the generators make; null to generate it */
function bakedMap(){
  try{
    const B=window.__edictum&&window.__edictum.maps,b=B&&B.v===1&&B.r&&Object.prototype.hasOwnProperty.call(B.r,REG.id)?B.r[REG.id]:null;
    if(!b||b.c!==MAP_COLS||b.r!==MAP_ROWS)return null;
    const G=genGeom(b.c,b.r),T=mapUnpack(b,G);if(mapSum(T)!==b.h)return null;
    const C=genComps(G,T,comps=>{b.n.forEach((nm,k)=>{if(comps[k])comps[k].name=nm;});},G.ROWS>FRONT_ROWS?FRONT_N:0);
    let leg=null,chart=null;
    if(G.COLS!==CHART_COLS||FRONT_ROWS!==CHART_ROWS){chart=new Int32Array(G.N).fill(-1);
      for(let r=0;r<Math.min(G.ROWS,CHART_ROWS);r++)for(let c=0;c<Math.min(G.COLS,CHART_COLS);c++)chart[r*G.COLS+c]=r*CHART_COLS+c;}
    if(REG_MER){leg=new Int32Array(G.N).fill(-1);for(let r=LEG.oy;r<Math.min(G.ROWS,LEG.oy+LEG.or);r++)for(let c=LEG.ox;c<Math.min(G.COLS,LEG.ox+LEG.oc);c++)leg[r*G.COLS+c]=(r-LEG.oy)*LEG.oc+(c-LEG.ox);}
    MAP_BK=b;return {...G,T,...C,npcLoc:Object.assign({},b.p),leg,chart};
  }catch(e){return null;}
}
/* ── the baked tables ──
   Two of the map's tables come from the map alone, the same for every player in the region, yet cost a phone over
   half a second on every load: the biomes (three noise fields, every hex; BIOME) and the large iron deposits (every
   land hex hashed and ranked; IRON_DEP). The build works them out with this same code and bakes them beside the map:
   b the biomes of the lowland and hills (mapBiomes, through the range coder), bh their checksum, d the deposits' hexes
   (gaps between them, in base 36). They are used only with the baked map they were made for (MAP_BK); without them,
   or with a damaged one, the page works them out as before. The build checks every region decodes to exactly the
   tables the code makes. */
let MAP_BK=null;
/* each lowland or hill hex's biome foretold from its three coded neighbours (mountains are always 6, the sea 0) and how
   near it lies to the sea; bit(k,b) as in mapLevels. A neighbour not yet coded (across the wrap) counts as sea */
function mapBiomes(T,nbr,coast,B,bit){
  const nb=(i,d)=>{const j=nbr[i*6+d];return j<0||T[j]<2?0:T[j]===4?6:j<i?B[j]:0;};
  for(let i=0;i<T.length;i++){
    const t=T[i];if(t<2||t>3)continue;
    const k=((nb(i,3)*7+nb(i,4))*7+nb(i,5))*3+Math.min(2,Math.max(0,coast[i]));
    if(t===3){B[i]=bit(k,B[i]===2)?2:5;continue;}
    if(bit(1029+k,B[i]===1)){B[i]=1;continue;}
    if(bit(2058+k,B[i]===2)){B[i]=2;continue;}
    B[i]=bit(3087+k,B[i]===3)?3:4;
  }
}
/* the decoding half of mapUnpack's binary range coder, over base64 s with np contexts: bit(k) */
function mapBits(s,np){
  const raw=atob(s),buf=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i);
  const P=new Uint16Array(np).fill(1024);let pos=1,code=0,range=0xFFFFFFFF;
  for(let i=0;i<4;i++)code=(code*256+(buf[pos++]|0))>>>0;
  return k=>{const p=P[k],bound=(range>>>11)*p;let v=0;if(code<bound){range=bound;P[k]=p+((2048-p)>>3);}else{code-=bound;range-=bound;P[k]=p-(p>>3);v=1;}
    while(range<16777216){range=range*256>>>0;code=(code*256+(buf[pos++]|0))>>>0;}return v;};
}
/* a baked table for map M: 'b' the biomes, 'd' the deposits' hexes in order; null to work it out */
function bakedTab(k,M){
  const b=MAP_BK;if(!b||!M)return null;
  try{
    if(k==='b'&&typeof b.b==='string'){const B=new Uint8Array(M.N);for(let i=0;i<M.N;i++)if(M.T[i]===4)B[i]=6;mapBiomes(M.T,M.nbr,M.coast,B,mapBits(b.b,4116));return mapSum(B)===b.bh?B:null;}
    if(k==='d'&&typeof b.d==='string'&&b.d){let p=0;const a=b.d.split(',').map(x=>p+=parseInt(x,36));return a.every((i,j)=>Number.isInteger(i)&&i<M.N&&M.T[i]>=2&&(j?i>a[j-1]:i>=0))?a:null;}
  }catch(e){}
  return null;
}
/* older Meridian records (map version 2) are moved into the larger map hex for hex */
function remapLegacy(d){
  if(!d||typeof d!=='object')return d;
  const leg=(d.loc&&d.loc.m===2)||d.cv===2;if(!leg)return d;
  const o={...d},m=c=>Number.isInteger(c)&&c>=0&&c<LEG.oc*LEG.or?(Math.floor(c/LEG.oc)+LEG.oy)*MAP_COLS+(c%LEG.oc)+LEG.ox:c;
  if(d.loc&&d.loc.m===2&&Number.isInteger(d.loc.c)&&Number.isInteger(d.loc.r))o.loc={c:d.loc.c+LEG.ox,r:d.loc.r+LEG.oy,m:3};
  for(const k of ['claims','conq','bx','rec'])if(Array.isArray(d[k]))o[k]=d[k].map(e=>e&&typeof e==='object'?{...e,c:m(e.c)}:e);
  if(Array.isArray(d.cities))o.cities=d.cities.map(c=>c&&typeof c==='object'?{...c,c:m(c.c)}:c);
  if(Array.isArray(d.intel))o.intel=d.intel.map(r=>r&&typeof r==='object'&&Number.isInteger(r.c)&&r.c>=0?{...r,c:m(r.c)}:r);
  o.cv=3;if(!o.reg)o.reg='meridian';return o;
}
/* A hex kept by number, as the charted map numbered it, on the grid it lives in now: the column and the row are
   the same, only the width of a row changed. The same hex on a map that did not grow, and anything that is not a
   charted hex, comes back untouched. Everything that was written down by hex before the frontier goes through
   this: a nation's own record (remapFront) and the border agreements the region shares (bdNorm). */
function frontCell(c){return Number.isInteger(c)&&c>=0&&c<CHART_COLS*CHART_ROWS?Math.floor(c/CHART_COLS)*MAP_COLS+(c%CHART_COLS):c;}
/* the other way: the number a hex of this page's map had on the charted map, or -1 for a hex of the frontier */
function chartCell(c){if(!Number.isInteger(c)||c<0)return -1;const r=Math.floor(c/MAP_COLS),k=c%MAP_COLS;return k<CHART_COLS&&r<CHART_ROWS?r*CHART_COLS+k:-1;}
/* when the frontier reached the live game, and with it the wider rows: a border agreement drawn before this was
   drawn on the charted map (bdNorm) */
const FRONT_AT=Date.UTC(2026,10,19,19,41,53);
/* Records from before the frontier (map version 4) move onto the larger map untouched: the charted hexes keep
   their column and row, so only the width of a row changed. Everything held by hex is counted again against it.
   Only on the record's own region's page: the width is this page's, and another region's rows are another width.
   A record of another region read here (a new device opens FIRST_REG; the admins' scan of every region) stays on
   map version 4 as it was, and normalize keeps its land (MAP_KEEP) for its own page to move. Moved with this page's
   width and marked version 5, it was kept so, saved so, and never moved again on its own page (19 Nov 2026).
   A record this moves, or remapLate puts right, is marked fz: everything in it is on this map, and stays so. */
const recReg=d=>typeof d.reg==='string'&&REG_BY_ID[d.reg]?d.reg:'meridian';
function remapFront(d){
  if(!d||typeof d!=='object'||MAP_COLS===CHART_COLS||recReg(d)!==REG.id)return d;
  if(!((d.loc&&d.loc.m===4)||d.cv===4))return d.cv===MAP_VER&&d.fz!==1?remapLate(d):d;
  const o={...d},m=frontCell,here=e=>e&&typeof e==='object'&&e.r===REG.id;
  if(d.loc&&d.loc.m===4)o.loc={...d.loc,m:MAP_VER};
  for(const k of ['claims','conq','bx','rec','isl','isx'])if(Array.isArray(d[k]))o[k]=d[k].map(e=>e&&typeof e==='object'?{...e,c:m(e.c)}:e);
  if(Array.isArray(d.cities))o.cities=d.cities.map(c=>c&&typeof c==='object'?{...c,c:m(c.c)}:c);
  if(Array.isArray(d.intel))o.intel=d.intel.map(r=>r&&typeof r==='object'&&Number.isInteger(r.c)&&r.c>=0?{...r,c:m(r.c)}:r);
  if(Array.isArray(d.dorm))o.dorm=d.dorm.map(e=>e&&typeof e==='object'&&Number.isInteger(e.c)?{...e,c:m(e.c),...(Array.isArray(e.w)?{w:e.w.map(q=>[m(q[0]),...q.slice(1)])}:{})}:e);
  /* roads, bridges and sea routes: every hex of the way, or the route is no longer a way and is dropped on load */
  if(Array.isArray(d.infra))o.infra=d.infra.map(r=>r&&typeof r==='object'?{...r,a:m(r.a),b:m(r.b),
    path:Array.isArray(r.path)?r.path.map(m):r.path}:r);
  /* the day's survey caches, which would otherwise sit on the wrong hexes until the day rolls over */
  if(d.svc&&typeof d.svc==='object'&&Array.isArray(d.svc.c))o.svc={...d.svc,
    c:d.svc.c.map(x=>Array.isArray(x)?[m(x[0]),...x.slice(1)]:x)};
  /* a joint venture proposed and paid for but not yet filed: the server copies its route from here as it stands */
  if(Array.isArray(d.jvp))o.jvp=d.jvp.map(e=>e&&typeof e==='object'&&e.w==='a'?{...e,ca:m(e.ca),cb:m(e.cb),
    path:Array.isArray(e.path)?e.path.map(m):e.path}:e);
  /* the rivers this nation named: a river is known by its lowest corner, 2 × hex + (0 top, 1 bottom) (rvKey,
     rvCorner), so the hex moves and the corner stays its top or bottom one. Names given in another region (before a
     move) are on that region's rows and stay as they are. */
  if(Array.isArray(d.rvn))o.rvn=d.rvn.map(e=>here(e)&&Number.isInteger(e.v)&&e.v>=0?{...e,v:2*m(e.v>>1)+(e.v&1)}:e);
  /* the expansion plan saved on the map page (mpSavePlan), and the bridges being thrown over a river in a war */
  if(d.mapPlan&&typeof d.mapPlan==='object'&&d.mapPlan.reg===REG.id&&Array.isArray(d.mapPlan.cells))
    o.mapPlan={...d.mapPlan,cells:d.mapPlan.cells.map(m)};
  if(Array.isArray(d.brg))o.brg=d.brg.map(b=>here(b)?{...b,c:m(b.c)}:b);
  /* the public works an edict opened, each at one of the nation's cities (edwOfCity) */
  if(Array.isArray(d.ew))o.ew=d.ew.map(w=>w&&typeof w==='object'?{...w,c:m(w.c)}:w);
  /* the National Research Laboratory's hex and the petition's suggested one, and laboratories this nation destroyed */
  if(d.nrp&&typeof d.nrp==='object'){const q={...d.nrp};if(Number.isInteger(q.c))q.c=m(q.c);if(Number.isInteger(q.sc))q.sc=m(q.sc);o.nrp=q;}
  if(Array.isArray(d.rsd))o.rsd=d.rsd.map(e=>e&&typeof e==='object'&&Number.isInteger(e.c)?{...e,c:m(e.c)}:e);
  /* the divisions: every seat, every seat taken in by merging, and every hex moved by hand. A seat that did not
     move would be read as open sea, and the division would quietly re-seat itself or lie dormant. */
  if(d.prov&&typeof d.prov==='object'&&!Array.isArray(d.prov)){const P={...d.prov};
    if(Array.isArray(P.l))P.l=P.l.map(q=>q&&typeof q==='object'?{...q,s:m(q.s),
      m:Array.isArray(q.m)?q.m.map(a=>Array.isArray(a)?[m(a[0]),...a.slice(1)]:a):q.m}:q);
    if(P.x&&typeof P.x==='object'&&!Array.isArray(P.x)){const X={};
      for(const k of Object.keys(P.x))X[m(Number(k))]=P.x[k];P.x=X;}
    o.prov=P;}
  if(d.cv===4)o.cv=MAP_VER;o.fz=1;return o;
}
/* A record the frontier's own build (from FRONT_AT, 19 Nov 2026) moved to version 5 moved only what that build knew
   of: the rivers it had named, the bridges it was building and the public works its edicts opened stayed on the charted
   numbers. And that build numbered the sites in a list of its own, which the frontier had shuffled (SITES): the finds,
   expeditions and expedition plans made since are numbered in it (SITE_FZ turns them into this list's). Each is put
   right once, by its own date: a river named, a bridge begun or a works opened before the frontier is on the charted
   map; a find made, an expedition sent or planned since, in that build's list. The saved expansion plan carries no
   date, so it is left as it is (a plan, which its player redraws). */
function remapLate(d){
  const o={...d},m=frontCell,old=t=>typeof t==='number'&&t<FRONT_AT,since=t=>typeof t==='number'&&t>=FRONT_AT;
  const here=e=>e&&typeof e==='object'&&e.r===REG.id,sf=s=>SITE_FZ&&Number.isInteger(s)&&s>=0&&s<SITE_FZ.length?SITE_FZ[s]:s;
  if(Array.isArray(d.rvn))o.rvn=d.rvn.map(e=>here(e)&&old(e.t)&&Number.isInteger(e.v)&&e.v>=0?{...e,v:2*m(e.v>>1)+(e.v&1)}:e);
  if(Array.isArray(d.brg))o.brg=d.brg.map(b=>here(b)&&old(b.s)?{...b,c:m(b.c)}:b);
  if(Array.isArray(d.ew))o.ew=d.ew.map(w=>w&&typeof w==='object'&&old(w.t)?{...w,c:m(w.c)}:w);
  if(Array.isArray(d.disc))o.disc=d.disc.map(e=>e&&typeof e==='object'&&since(e.t)?{...e,s:sf(e.s)}:e);
  for(const k of ['exp','exp2','exp3'])if(d[k]&&typeof d[k]==='object'&&since(d[k].t0))o[k]={...d[k],s:sf(d[k].s)};
  if(d.xb)o.xb=[].concat(d.xb).map(x=>x&&typeof x==='object'&&since(x.t)?{...x,s:sf(x.s)}:x);
  o.fz=1;return o;
}



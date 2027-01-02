/* ───────── round 3 (d): first steps, help, toasts, the bell, repeals, loyalty, names ───────── */

/* Help: every system in plain words, with the game's own numbers */
const HELP_SECS=[['start','Getting started'],['issues','Edicts'],['time','Time'],['pop','Population and growth'],['land','Land'],['cities','Cities and buildings'],['trade','Resources and trade'],['mig','Migration'],['nb','Neighbours and goodwill'],['war','War'],['alli','Alliances'],['spies','Spies'],['exp','Expeditions'],['games','The Meridian Games'],['navy','The navy'],['cab','Cabinet and succession'],['npc','Computer nations'],['world','Regions and moving'],['track','Keeping track']];
const INTEL_FX={caught:'Your agent is arrested. Happiness falls, the arrest costs goodwill, and the next agent takes an hour longer to train.',nothing:'Nothing happens.',dossier:'You see their army, readiness, defence spending, alliance and military policies.',survey:'Their weakest border hex is marked: your attacks on it are 25% stronger for 6 hours.',theft:'Science +2 and military +1, once a day for each nation you spy on.',sabotage:'Their defences against you are 25% weaker for 2 hours.',informant:'Your attacks on them are 15% stronger for 6 hours, and you see their army.',master:'Their defences are 25% weaker for 3 hours, their weakest hex is marked, you see their army, and you gain a readiness point (one every 30 minutes at most, and none when your army is already fully ready).'};
/*@lazy help*/
/*@lazy-view*/
function helpBody(n){
  const fp=k=>fmtPopShort(featureAt(k)),hrs=ms=>{const h=ms/3600e3;return h===1?'an hour':h+' hours';},mins=ms=>Math.round(ms/60000)+' minutes';
  const pace=freqLabel(n?n.freq:FREQ_DEF).toLowerCase();
  const yrDays=YEAR_MS/DAY,dcs=Object.values(SITE_DC),blocs=NPC_BLOCS.map(b=>b.name.replace(/^The /,'the '));
  const navy=ISSUES.filter(i=>!i.fo&&(!i.ca||caIssueOn(i))&&!/\{/.test(i.t)&&i.req&&/coast/.test(reqText(i))&&!/policies/.test(reqText(i))&&i.o.some(o=>o.e&&o.e.p&&o.e.p.navalFleet)).map(i=>'‘'+i.t+'’').slice(0,3);
  const lake=ISSUES.some(i=>(!i.ca||caIssueOn(i))&&i.req&&/landlocked/.test(reqText(i))&&i.o.some(o=>o.e&&o.e.p&&o.e.p.navalFleet));
  const recN=i=>i.o.filter(o=>o.e&&o.e.rec).length,rec=ISSUES.filter(i=>!i.fo&&(!i.ca||caIssueOn(i))&&!/\{/.test(i.t)&&recN(i)).sort((a,b)=>recN(b)-recN(a)).map(i=>'‘'+i.t+'’').slice(0,3);
  const num=k=>k<=12?['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'][k]:String(k),Num=k=>cap1(num(k)),cost=c=>list(costText(c).split(', '));
  const go=(v,l)=>`<p class="help-go"><button class="linkish small" data-act="go" data-v="${v}">${l} →</button></p>`,G=v=>n?v:'';
  const ul=a=>`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  const body={
    start:`<p>You lead a nation in ${REGION}. Edicts land on your desk, and every decision moves your nation’s census figures: its freedoms, economy, health, happiness and dozens more. As your people multiply you claim land, found cities, trade, make friends and, if you must, go to war.</p>
      <p>The game runs in real time and keeps going while you are away. Other players see your nation, and ${num(npcsUp(null).length)} computer-run nations share the region with you.</p>
      <ol class="help-ol"><li>Answer the edicts waiting on your desk.</li><li>Settle on the map, if you skipped it when founding.</li><li>Spend land credits as they arrive, to grow your borders.</li><li>Put up buildings in your capital and found more cities.</li><li>Trade spare resources, write to your neighbours and send explorers.</li></ol>`,
    issues:`<p>Each edict sets out a matter before your government (a Senate in a republic, the Crown’s council in a kingdom, and so on), and its speakers argue for several motions. Choosing one changes your census figures, and some also enact or repeal a policy, shift the budget, move a minister’s loyalty or change how a neighbour sees you. The result page shows every change, and how far a change in Prosperity moved your economic output. A veto dismisses the edict and leaves your nation as it was.</p>
      <p>A figure moves less the closer it is to the end it is heading for, so a high figure rises slowly and a low one falls slowly. A rise goes up to 30% further when the figure has a long way to go, but a fall is never made bigger than the edict says. Prosperity is gentler at the top, because economic output follows its square: a rise there keeps at least 40% of its size.</p>
      <p><b>Beyond the top.</b> No figure is wasted at the end of its scale. At 100, a rise in Prosperity carries on beyond the bar, and income per head keeps climbing the same curve; a fall takes from what lies beyond first. And whenever a good figure cannot take all of a rise (or Crime and Corruption all of a fall) because it is near or at its end, what it could not take goes into your Productivity. Some motions raise Productivity outright. The result page shows both.</p>
      <p><b>Productivity</b> multiplies your output per person and has no top. It grows a little every day while Education, Science and Economic Freedom average more than ${PD_FROM}, by up to ${Math.round(PD_DAY*100)}% a day when they average 100, more slowly the higher it already is. The Growth section of your Nation page shows what limits your output, and the Statistics page shows Productivity and how fast it grows.</p>
      ${issHelp()}
      <p>A new edict arrives ${pace}${n?'':' by default'}. A new nation’s first edicts come sooner: the fourth ${EDICT_FIRST} minutes after founding and the fifth ${EDICT_NEXT} minutes after that. You can change the pace in Settings, from ${FREQS[0][1].toLowerCase()} to ${FREQS[FREQS.length-1][1].toLowerCase()}. Up to ${CAP_BASE} edicts wait on your desk (${CAP_VIP} for members of the Chancery Club, while the membership is paid); while it is full, no new ones arrive, and an edict that would have arrived is not kept for later.</p>
      <p>Some stories continue: a follow-up can arrive some hours after your decision. Edicts often draw on your land, your coast and your neighbours, and players next door can raise a matter with you that lands on your desk. In Settings you can ask for more or fewer edicts on each topic.</p>
      <p><b>Keepsakes.</b> A hundred edicts also leave a small design for Customise behind, a different one for each answer: an epithet, a decree stamp, a banner pattern or a marker over your capital. Such an edict says so under its heading, and the result page shows what your answer brought. The Collection in Customise names the edict of every piece you do not have yet.</p>
      <p><b>Sackings.</b> Now and then, at most once a day and three times a week, an edict puts one of your officials in trouble by name: a minister, a governor or a mayor. Its motions are what becomes of them (a lighthouse, a pension, a trial, the backbenches), or you keep them on. Under “Another fate…” there are more, and some governments have fates of their own: only a corrupt dictatorship can quietly get rid of someone. When a minister goes, choose the successor on the result page, at no cost in loyalty. Government › Cabinet shows where your former officials are now; some write postcards, and some come back.</p>
      <p><b>Crises.</b> One to three times a week, at a random hour of your day, a crisis lands on your desk, even a full one. It has a clock of twelve hours (a holiday stops it). Decide in time and it is an edict like any other; when the clock runs out, the minister it names signs the cabinet’s motion in your name, and the bell tells you what they chose. A crisis cannot be vetoed, but you can leave it to the cabinet at once. Crises start once your nation is two days old and has made ten decisions.</p>
      <p><b>Gambles.</b> Some motions show their odds, such as “Two in three: the levee holds”. Choose one and the result page rolls a number from 1 to 100: at the odds or under, it comes off and goes better than a safe motion would; above, it goes worse. Each roll is fixed when the edict arrives, so trying again later changes nothing. Settings › Display turns the sound of a decision on or off.</p>
      <p><b>Pictures.</b> Every edict has a drawing. To read without them, turn off “Show pictures on edicts” under Your layout in Settings › Display.</p>${G(go('issues','Open edicts'))}`,
    time:`<p>Everything happens in real time. A year of game time passes every ${yrDays===1?'day':yrDays+' days'}, so leaders and ministers grow a year older every ${yrDays} days, and the statistics count years the same way. Computer nations pass one law a day. Buildings, expeditions, readiness and spies all recover or finish on the clock, whether or not you are playing.</p>`,
    pop:`<p>Your population grows along a curve towards what your land can support, its capacity. Capacity comes from the land you hold: reclaimed land and farmland support the most people, mountains the fewest. Each city adds room for about 6 million more and each building about 1 million, and the total rises with science and health and falls when food runs short. On top of that, capacity creeps up a little every day while Science and Health average more than ${DN_FROM}, by up to ${(DN_DAY*100).toFixed(1)}% a day, so a nation that has filled its land still grows. Late buildings (Vertical Farms, the Arcology, Orbital Habitats and the Orbital Elevator) add room for hundreds of millions to billions more, and when free land runs out your engineers can reclaim land from the sea.${n&&n.pk?` Right now ${esc(n.name)} can support about ${fmtPop(n.pk)}.`:''}</p>
      <p>How fast you grow depends on health, safety, happiness and wealth, on food, hospitals, housing and your Minister of Health and Education. Income tax above 50% slows growth. Size matters too: a young nation grows up to twice as fast until it reaches ${fmtPopShort(BOOM_TO)} people (and ${Math.round((NEW_BOOST-1)*100)}% faster again for its first ${NEW_DAYS} days), and above ${fmtPopShort(DAMP_FROM)} growth gradually slows, to about half its pace near 2 billion. Above capacity, the population slowly shrinks. Migration adds or takes people on top.</p>
      <p>At set populations you reach milestones. They unlock buildings, more cities and bonus land credits, declaring war (at ${fp('war')}), founding alliances (at ${fp('alli')}) and bidding to host the Games (at ${fp('host')}). The Growth section of your Nation page lists them all.</p>`,
    world:`<p>The known world has ${REGIONS.length} regions, from ${esc(REGIONS[1]?REGIONS[1].the:'')} to ${esc(REGIONS[REGIONS.length-1].the)}, each with its own lands, climate and ${'computer-run nations'}. You live in ${esc(REG.the)}. The World page shows every region, its nations and how many players live there.</p>
      <p>You can move your nation to another region. Your people, laws, cabinet, treasury, history, honours and museum come with you. Your land starts again: you choose a new capital on arrival and begin with the core of ${CORE_HEXES} hexes, and three quarters of the land credits you have earned can be spent again there: a quarter is lost in the move. Other cities stay behind, and half of their building materials come with you; your capital’s buildings are rebuilt at the new capital. Wars end, and alliances and trade deals lapse. After a move you must wait 14 days before the next.</p>${G(go('world','Open the World page'))}`,
    land:`<p>You start with a core of ${CORE_HEXES} hexes round your capital. Every hex beyond that is your choice, paid for with land credits. Your nation is founded with ${FOUND_CREDITS} (a whole block of land) and every city you found earns ${CITY_CREDITS}. Your first days earn more: the charter list, a daily desk worth double in your first week, and 2 credits each for coming back on a second and a third day. You earn more as your population grows, and bonus credits at milestones, from some edicts and from remarkable discoveries. Credits you would rather not spend on land can be signed over to the National Research Laboratory, ${RS_RULES.lcPer} of them for one Research Credit. A nation may hold at most ${HEX_MAX.toLocaleString('en-US')} hexes; once it does, the laboratory takes its land credits at ${RS_RULES.lzPer} for one.</p>
      <p>On the map, select a highlighted block next to your border, or a dotted shore your harbours reach across the water (an island, or the far side of a bay). A block is up to seven hexes, and each hex costs one credit; you can also claim a single hex. Claims must be within 68 hexes of your capital or within reach of one of your cities (15 hexes, growing with each building up to 30, and up to 15 more as the average upgrade colour of its buildings rises to gold), and not within two hexes of another nation’s capital. The first claim on a free hex wins, and claimed land stays yours unless it is taken in war or given away.${typeof RELEASE_MS==='number'?` A claim made in the last ${hrs(RELEASE_MS)} can be released for its credit back, as long as no city stands on it, no colony landed on it, it was not taken in a swap, and no expedition or fleeting party needed it to reach its site.`:''}</p>
      <p>“Spend them for me” picks the free hexes closest to your capital, and “Spend new credits automatically” does that whenever a credit arrives. Neither takes land behind another nation’s lines: a pocket inside its borders, land it surrounds more than you do and has a city nearer to, or a shore beside its land that only your harbours reach. You can still claim such land yourself. Automatic claims show in the bell.</p>
      <h3 class="help-h3">Land from the sea</h3>
      <p>Some edicts for coastal and island nations offer to build a dyke, fill in a bay or raise an artificial island${rec.length?`, such as ${list(rec)}`:''}. Choose to build and shallow sea that touches only your own land becomes reclaimed land, the richest farmland there is, up to ${REC_MAX} hexes from edicts.</p>
      ${typeof ISL_AT==='object'?`<p>Three edicts raise an island of your own, the first after your ${ISL_AT[0]}th decision, the second after your ${ISL_AT[1]}th and the third after your ${ISL_AT[2]}th. Four or five hexes of free sea, a hex of water clear of every coast and no more than ${ISL_REACH} hexes out from your land, become reclaimed land, yours at once without a land credit. With no such sea near your land, the edict waits until there is.${typeof ISD_AT==='object'?` Three more build on them: after your ${ISD_AT[0]}th decision a town on one of your islands, founded free and on top of the cities you may found; after your ${ISD_AT[1]}th a land bridge across free sea from an island to your other land; after your ${ISD_AT[2]}th ${ISD_GROW} more hexes of land for one island. Where there is no room for them, the land office pays bonus land credits instead.`:''}</p>`:''}
      <p>When the land runs out (fewer than ${RECW_NEAR} free hexes on your border, or less than ${Math.round(RECW_FREE*100)}% of the region unclaimed), your own engineers can reclaim more from the Territory section of the Nation page: one hex at a time, for ${costText(RECW_COST)} and a tenth more for every hex they have already won, up to ${RECW_MAX} hexes.</p>${G(go('map','Open the map'))}`,
    cities:`<p>Your capital is your first city. Your first building opens a second, and your first gold upgrade (a building’s fifth) opens one more. More cities unlock at population milestones and as your land grows (one at every million km² up to 9 million, then one at every 10 million up to 100 million), and every colony you plant across the sea, of any kind, opens one more (up to ${COL_CITIES}): ${MAX_CITIES} cities at most. A city captured in war never counts against them: captured cities have a limit of their own, ${CQ_MAX} for every nation (Captured cities, the next topic). Founding one costs ${cost(CITY_COST)} from your stockpile, and it must stand on land you hold, at least ${CITY_MIN_DIST} hexes from any other city. The three best sites are numbered on the Cities page and marked on the map with numbered, dashed hexes. Select any free hex of your land on the map to see the land a city there would work, shaded, what its buildings would add and how the hex ranks. That land yields to your nation already, city or not: a city adds what its buildings make of it.</p><p>Every hex of your land also says how its land ranks among all you hold, also under a city or too close to one: by what your land within ${CITY_DISTRICT} hexes of it yields, and by its coast. The three best places are listed under Your best land, beside the map when no hex is selected.</p>
      <p>Cities work the land within two hexes, expanding to three at two million city residents. Overlapping production areas count each hex once. ${blkHelp()}</p><!--part:city-build--><p>Each city builds one thing at a time, fits one upgrade and raises one level of walls; anything ordered while a crew is busy waits in the nation’s construction queue${typeof BQ_BASE==='number'?` (up to ${BQ_BASE} works)`:''}, paid for, and starts on its own; buildings are paid for from your stockpile and take hours to finish, wonders a day. Cancelling a project returns half the materials.</p>
      <!--part:tier-words--><p>${tierHelp()}</p><!--part:city-build-->
      <p>Production buildings raise output; society buildings help growth, the economy and your census figures; wealth buildings look after the nation’s money; defence buildings strengthen your army and borders; wonders do a little of everything. Some need hills, oil, a coast or high science, and more unlock at milestones. A city works for whoever holds its hex, so a captured city serves its conqueror. Army strength bonuses from buildings and their upgrades add together with no national ceiling.</p>${G(go('cities','Open cities'))}`,
    trade:`<p>There are five resources: ${list(RES.map(resName))}. Lowland yields food and a little iron, hills timber and some iron, mountains iron, and coasts add food. Oil comes from scattered deposits. Large iron deposits lie here and there across the map, worth ${IRON_DEP_YIELD} iron a day each, twice that with an Iron Mine, which a deposit lets you build without hills. Goods come from industry, which grows with your economy and science, and from harbours.</p>
      <p>Your nation needs an amount of each that grows with its size. Food also feeds the people out on your land: beyond a core that grows with your population${n?` (${fmt0(Math.max(CORE_HEXES,budgetOf(n.pop||0)))} hexes for you now)`:''}, every hex of land you hold eats ${fmtAmt(FOOD_EAT)} a day, ${Math.round(FOOD_TIER_K*100)}% more at each of ${FOOD_TIERS.map(t=>t+'M').join(', ')} people. A lowland hex grows ${fmtAmt(2.4*FOOD_LAND)} (${fmtAmt(FOOD_LAND)} more on the coast), hills ${fmtAmt(FOOD_LAND)} and mountains ${fmtAmt(0.2*FOOD_LAND)}, so mountainous land can leave you short of food; a fed nation grows at full pace, and a hungry one more slowly. The same people burn ${fmtAmt(TIMBER_BURN)} timber a hex a day as firewood, less than any land grows (lowland 0.6, hills 1.4, mountains 0.3). Big cities eat too: a city past its first million residents takes ${fmtAmt(CITY_EAT)} food a day for every million more. A Cannery turns food nothing else needs into goods (four to one), and stops by itself when food runs short. What is spare flows into your stockpile, up to ${stockCap(n)} of each (${spoilPct(FOOD_SPOIL)}% of the food spoils on the way: a Granary cuts that, and a gold one stops it), and pays for cities, buildings, expeditions and Games bids. Shortages hurt: too little food slows growth, too little iron or oil weakens your army, and too little goods, timber or oil drags on the economy.</p>
      <h3 class="help-h3">How the stockpile always grows</h3>
      <ul class="help-ul"><li><b>The state keeps a share.</b> Even when your people use everything your land makes, ${Math.round(GB.SHARE*100)}% of what you produce (less what you export) still reaches the stockpile.</li>
        <li><b>A bigger population makes more goods.</b> Goods grow by ${GB.POP_K} × the square root of your population in millions a day: roughly ${fmtAmt(GB.POP_K*Math.sqrt(5))} at 5 million, ${fmtAmt(GB.POP_K*10)} at 100 million and ${fmtAmt(GB.POP_K*Math.sqrt(1000))} at a billion.</li>
        <li><b>Nobody is stuck.</b> A resource below the price of the cheapest thing it pays for gains at least ${GB.TRICKLE} a day until you can afford it.</li>
        <li><b>Iron without hills.</b> Ore Pits give iron to cities with no hills nearby; where there are hills, build an Iron Mine.</li>
        <li><b>Your first Factory runs without oil.</b> Every Factory makes ${BUILDINGS.factory.res.goods[1]} goods a day; the ones after the first use 1 oil a day each.</li>
        <li><b>Playing pays.</b> Daily desk tasks pay ${ddGift('iron')} iron or goods (${DD_GIFT} of the others), a cleared desk brings ${DD_CLEAR.iron} iron and ${DD_CLEAR.goods} goods, and every new achievement rank ${RANK_GIFT.iron} of each.</li></ul>
      <p>The stockpile bar on spending pages says when a resource is slow, why, and what would help.</p>
      <h3 class="help-h3">The Bureau’s market</h3>
      <p>On the Trade page you can hand over a surplus for a resource you are short of, at the Bureau’s price. The first units of the day fetch the best rate (${Math.round(GB.MKT_HI*100)}% of their value), falling to ${Math.round(GB.MKT_LO*100)}% as the day’s ${GB.MKT_DAY} units fill. Trade deals with other nations pay better, so use the market to fill a gap.</p>
      <h3 class="help-h3">Trade deals</h3>
      <p>A trade deal swaps a daily flow of one resource for a flow of another, for as long as both sides keep it. By land and sea it carries up to ${AIR_RULES.land} a day of each and costs nothing to send; an order by air, from an Airport, carries up to ${fmt0(AIR_RULES.order)} and burns oil by its cargo. You can hold up to ${MAX_DEALS} deals and offers at once (one more for each Market Hall, and more in a trade bloc or with a Common Market). When every slot is taken you can rent one more for a week with goods from your stockpile. A deal can run for 7 or 30 days or with no end date, and you can answer a player's offer with a counter-offer. A computer nation accepts at once if you can spare what you offer and it can spare what you ask, it is not already well supplied with your resource, and the price is fair; players answer when they next play. A war between two nations suspends their deals.${typeof C3_HOSTILE==='number'?` A computer nation that regards you as hostile (goodwill ${String(C3_HOSTILE).replace('-','−')} or lower) freezes its deals with you and refuses new ones.`:''}</p>${G(go('trade','Open trade'))}`,
    mig:`<p>People move towards nations that are richer, happier, freer, safer, healthier and better educated, within ${MIG_RANGE} hexes of each other’s capitals. Income tax above 45%, overcrowding, war and occupied land put them off, and a nation that is losing land in a war sends out refugees.</p>
      <p>Arrivals and departures are each capped at half of natural growth, so migration bends your growth but never rules it. Open Borders, a Border Wall, Skilled Worker Visas and an Exit Tax all change the flows, and a Diplomata draws 3% more arrivals. The Migration tab in Statistics shows who comes and who goes.</p>`,
    nb:`<p>Your neighbours are the nearest nations within ${NB_RANGE} hexes, up to three of them. Border disputes, trade quarrels and shared stories involve them, and the Diplomacy page lists them.</p>
      <p>Goodwill runs from −${GW_MAX} to +${GW_MAX}, from Hostile to Firm friends. It moves with the edicts you decide, and falls when you declare war on a nation (−15), take its land (−3 a hex), are caught spying on it (−5, or −10 if it is your ally) or send explorers across its land. Withdrawing your troops when you make peace earns +8. Players keep their own record of you, shown on their page.</p>
      <p>Computer nations count goodwill (up to 20 points either way) in their affinity with you, and a hawkish computer neighbour that dislikes you may go to war.</p>`,
    war:`<p>Declaring war unlocks at ${fp('war')} people. Player nations below that size are protected: nobody can declare war on them, computer nations leave them alone, and they are not drawn into their allies’ wars. A Pacifist Constitution forbids declaring war, though an edict may let you change it.</p>
      <h3 class="help-h3">Your army</h3>
      <p>Strength, in brigades, comes from your population, military score, defence spending, science, policies and supplies of iron and oil. Your army has ${READY_BASE} readiness points (${READY_BASE+RESERVE_READY} with an Army Reserve), and one returns every 15 minutes (10 with Rapid Mobilisation, and 5% sooner for each joint military training pact at work). Each attack uses one point and costs a little wealth and happiness.</p>
      <h3 class="help-h3">What a war is for</h3>
      <p>When you declare war you choose its aim. A <b>border war</b> takes up to ${BORDER_CAP} hexes, and the enemy capital is safe. A <b>conquest</b> has no limit and may end in a siege of the enemy capital; it costs happiness at home and a little goodwill with every other nation of the region. A <b>raid</b> takes no land: each victory brings back materials, and the hex raided yields nothing for a day. Whoever declared the war set its aim, and the other side fights back as it likes.</p>
      <h3 class="help-h3">Attacking</h3>
      <p>Select an enemy hex outlined in red on the map. You can strike hexes next to your land or your allies’ land, or up to 3 hexes beyond across unclaimed land or shallow sea, losing 15% of your strength for each hex crossed and 25% more by sea unless you have a Blue-Water Navy. A capital can only be taken at the end of a siege. The panel shows your chance, between 5% and 95%: hills and mountains, fortresses, walls, defence policies and the hexes around the target all count, and spies can tip it. A computer nation may strike back at once. Your army may take 28 hexes in any 21 hours (land taken in a hostile landing counts twice); a General Staff raises that to 33, and High Command to 38.</p>
      <!--part:war-sieges--><h3 class="help-h3">Sieges and the fall of a nation</h3>
      <p>In a war of conquest, an enemy capital can be besieged once it is all the land its nation has left, or once every hex around it is held by you or your allies. The besieged player is told at once, by post as well if they take war letters. After ${hrs(SIEGE_MS)} your army may make the final assault (a capital’s Economic Defence adds three hours per level), until ${hrs(SIEGE_MAX)} after the siege began; the capital’s last defenders make it ${Math.round((CAP_DEF-1)*100)}% harder to take. If it falls and the nation has another city, its government moves to the biggest (the one with the most finished buildings) and the war goes on: the land stays with whoever holds it, and the attacker must lay siege to the new capital. Only when the last capital falls does the nation fall with it: it leaves the map, the land its enemies took stays theirs, and the rest lies open. A computer nation has no government to move: its capital can be besieged once its other cities are taken, and when that falls the nation is gone for good, its seat in the Assembly with it. Each of the region’s other computer nations then rolls the dice: with a chance of ${Math.round(NPC_COND_P*100)}% it condemns the conqueror, thinks ${NPC_COND_GW} points less of it and asks the Assembly to condemn it as well. A fallen nation gains nothing more: its people, economy and stores stand as they were on the day it fell, it gets no edicts, and it is marked Fallen wherever its name appears. Its player can rise again in the same region, with 3 bonus land credits, a quarter of its materials and ${SHIELD_MS/DAY} days in which nobody may attack it, or start anew in another region. Either way they keep their achievements, portrait, flag, coat of arms, currency, script and history. The conqueror decides the fallen capital’s fate in an edict: every such edict offers to take it over as a city of its own (a captured city never counts against the cities a nation may found) or to raze it, and each also offers one or two other fates of its own, such as plundering it, setting it free or leaving it in ruins. Any other city on land you take in war, a computer nation’s too, brings an edict the moment you take it: keep it as a captured city, raze it, sack it and hold it under occupation, or give it back. Until you decide, it stays under your occupation. You may keep up to ${CQ_MAX} captured capitals and cities in all, and more with a Hall of Keys: the topic Captured cities has the ladder. If its nation falls before you decide, the edict still waits for you, but nobody is left to hold a sacked city for, so it is left in ruins, and a city you give back becomes a free city.</p>
      <p>A nation under siege may surrender instead: the war ends on current lines, it pays ${Math.round(TRIB_SHARE*100)}% of its spare materials to the besieger for ${TRIB_MS/DAY} days, and a truce holds for ${truceWord('',true)}.</p>
      <h3 class="help-h3">Sieges of cities</h3>
      <p>Every enemy city but a capital is besieged before it is stormed. Select it on the map and lay siege: it uses no readiness, and the assault can go in once the siege has stood as long as the city’s people say: 30 minutes for a city of under a million, an hour for one to three million, two and a half hours above three million. The siege then holds for a day of assaults. When it begins, an edict lands on your desk at once, one of fifty: each answer hastens the siege by half or draws it out by half again, and some are a gamble between the two. A raid takes no land, so it needs no siege.</p>
      <!--part:war--><h3 class="help-h3">Defending</h3>
      <p>The defender can act too. Spend a point of readiness to fortify one of your hexes for ${hrs(FORT_MS)} (${Math.round((FORT_DEF-1)*100)}% harder to take, ${FORT_MAX} at a time). Your troops fight ${Math.round((RALLY-1)*100)}% harder to win back a hex lost within the day, and a city rises ${Math.round((LIBERATE-1)*100)}% stronger to free itself from an occupier. If enemies took your land while you were away for more than ${hrs(GRACE_AWAY)}, your people rally when you come back: nobody may attack you for ${GRACE_MS/DAY} days, at most once every ${GRACE_GAP/DAY} days. The grace ends if your army attacks land that was never yours.</p>
      <h3 class="help-h3">Military buildings</h3>
      <p>Besides the Barracks (army strength) and the Fortress (hexes near the city harder to take), four buildings help a nation at war. A <b>Drill Ground</b> brings readiness back 20% sooner (30% with all five upgrades), and an <b>Arsenal</b> holds one more point of readiness (two with all five) and adds 2% to your army; each needs a Barracks, and a nation has one of each. A <b>Naval Dockyard</b>, in a coastal city, lets your troops cross the water without the 25% loss, and makes your coastal hexes within 3 of the city 25% harder to take (35% with all five). A <b>Military Hospital</b> cuts the people a war costs by 20% (30% with all five), and when a war ends, a quarter of the people it cost come home over the next week. Like any building, the Dockyard and the Hospital work for whoever holds their city; the Drill Ground and the Arsenal count only in a city of your own that you hold.</p>
      <p>At 25 million people a <b>General Staff</b> (one per nation; it needs a Barracks and an Arsenal) lets your army take 33 hexes in any 21 hours instead of 28, and adds 2.5% to your army (5% with all five upgrades); it uses 2 iron and 1 oil a day, and its city’s mood drops 3. With all five upgrades, retool it to <b>High Command</b> for 38 hexes in any 21 hours, in one of three lines: Blitz Command (readiness 10% sooner), Occupation Command (land you took in the last day 15% harder to win back) or Combined Operations (land taken in a landing counts once). It counts while you hold its city, other nations can see it, and each hex past the twenty-eighth in 21 hours adds to war weariness.</p>
      <!--part:war-cost--><h3 class="help-h3">The cost of war</h3>
      <p>A war uses food, timber, iron, oil and goods every day, on top of what the nation needs in peacetime, and each war costs more than the last: two at once cost nearly three times one, three cost five times. Every occupied city needs a garrison. Short of materials, cities grow restless and produce less, and a city at war whose mood falls under ${STRIKE_AT} goes on strike and produces nothing. War also slows population growth, and several wars at once, hunger and war weariness make the population shrink. Weariness builds every day at war, and faster with more wars, wars of conquest and land lost; at 100 the government sues for peace on current lines with every enemy. While you are away for half a day or more it climbs to ${WW_BACK} at most, unless it stood there already when you left. While cities complain or strike, war edicts land on your desk until there is peace.</p>
      <!--part:war--><h3 class="help-h3">Seeing the war</h3>
      <p>Tick War under the map’s layers to see sieges with their countdown, fortified hexes, hexes fought over in the last day, raided hexes and war memorials. Wherever a nation fell with its last capital, a monument to it stands on the map whatever layers are ticked: click it to read about the nation that fell. After each attack a battle report shows the dice, the odds the referee used and everything that counted.</p>
      <!--part:war-cost--><h3 class="help-h3">War reports</h3>
      <p>When a war ends, its report goes into the Wars section of your Nation page, which visitors can read too: how long it lasted and how it ended, battles fought and won, hexes taken and lost, the materials its upkeep took and the people it cost.</p>
      <h3 class="help-h3">War industry</h3>
      <p>A nation with a Factory can switch its factories to munitions, from the Army panel on the map. After ${WIND_MS/3600000} hours of retooling, while the nation is at war, each Factory makes ${MUN_GOODS} fewer goods a day and adds ${Math.round(MUN_ARMY*100)}% to the army, up to ${Math.round(MUN_MAX*100)}%. Factories can switch once a day.</p>
      <h3 class="help-h3">Veterans and memorials</h3>
      <p>After a war of three battles or more, the veterans come home. Pay them pensions (food and goods for a month, and happier cities), keep them in a reserve (one more readiness point and a stronger army for a month), or send them back to civilian life. After a costly war the nation may raise a memorial, which lifts its cities’ mood for good.</p>
      <!--part:war-peace--><h3 class="help-h3">Handing over land</h3>
      <p>A hex you take in war can go to another nation whose land touches it. Choose who gets it under “If it falls” before you attack, or select the hex later and hand it over. A nation too small for war cannot be given land. The hex still counts as land taken in war, so its new holder can hand it on, or give it back.</p>
      <h3 class="help-h3">Alliance wars</h3>
      <p>${typeof cptOn==='function'&&cptOn()?'You are not at war because an ally is. When someone attacks a member of your defence pact, it calls you to arms, and you choose whether to join the war. If you join, the war is your own: it begins at once, and it ends with your own peace. Your divisions fight only where you send them. A nation that is at war joins or leaves a defence pact when it is at peace.':'Attack a member of an alliance and its allies are at war with you too. When someone attacks your ally, you are at war with the attacker. Allied troops join each other’s attacks and defences, at half strength and less with distance.'}</p>
      <h3 class="help-h3">Making peace</h3>
      <p>Offer peace on current lines, where everyone keeps what they hold, or withdraw from the land you took. While your offer stands your army holds its fire, so offering peace stops your own attacks; you can take the offer back. The war ends when both sides have offered, or ${hrs(PEACE_AUTO_MS)} after an offer the other side has not answered: silence counts as yes. An offer cannot be refused, but until it takes effect the other side may fight on. A nation that has stopped playing is given less, because there is nobody there to answer: ${hrs(peaceWaitMs('quiet'))} once it has gone quiet, ${hrs(peaceWaitMs('neglect'))} once it is neglected, ${hrs(peaceWaitMs('unrest'))} once its cities are in unrest, and none at all once it is dormant. A computer nation makes peace at once unless you hold its land, and after a day or two of fighting it offers peace on current lines itself.</p>
      <p>Once peace is made, however it came, a truce of ${truceWord('')} stops either side declaring war again, and a computer nation will not join your alliance for three days.</p>
      <!--part:war--><h3 class="help-h3">When computer nations attack</h3>
      <p>Every ${hrs(WAR_SLOT)}, a hawkish computer nation that shares a border with you may declare war if it dislikes you: low goodwill, very different values, or you hold its land. None will in your first ${NPC_GRACE/DAY} days, or within ${NPC_COOL/DAY} days of making peace with you. At war, it may seize a border hex every ${hrs(WAR_SLOT)}.</p>${G(go('diplomacy','Open diplomacy'))}`,
    alli:`<p>Founding an alliance unlocks at ${fp('alli')} people; you can join one at any size, when invited or by asking. A nation belongs to one alliance of each type (a defence pact, a trade bloc, a cultural union and a research accord), as many as its people allow. ${typeof cptOn==='function'&&cptOn()?'Only a defence pact’s members stand by each other in war: when one is attacked, the others get a call to arms.':'Only a defence pact’s members defend each other and join each other’s attacks, and when one is attacked the others get a call to arms.'}</p>
      <p>An alliance has a leader, up to ${AL_RULES.officers} officers and its members. The leader writes the charter (name, motto, banner, map colour, type and who may join) and gives out roles; officers invite and admit nations. If the leader leaves or has not played for 7 days, the longest-serving officer or member who still plays takes over, so an alliance outlives its founder.</p>
      <p>Its type adds a bonus for every member: ${Object.values(AL_TYPES).map(t=>t.n.toLowerCase()+' ('+t.d.replace(/\.$/,'').toLowerCase()+')').join('; ')}.</p>
      <p>Members earn the alliance renown each day by playing, trading with each other, sending each other gifts, fighting in each other’s wars and answering calls to arms, and by giving to its treasury. An alliance starts with ${AL_RULES.places} member places, and each level adds two more and new banner designs. The leader and officers spend the treasury on projects: ${Object.values(AL_PJ).map(p=>p[0]).join(', ')}. Members also share a private channel.</p>
      <p>Two nations may sign treaties on the Diplomacy page’s Treaties tab: ${TY_RULES.kinds.map(k=>TY_K[k][0].toLowerCase()+' ('+TY_K[k][1].replace(/\.$/,'').toLowerCase()+')').join('; ')}. Either side ends one with ${TY_RULES.notice/DAY} days’ notice, or breaks it at once, which costs goodwill and stays on its record for ${TY_RULES.record/DAY} days.</p>
      <p>Alliances may sign pacts with each other, so that no member of either attacks a member of the other, and name rivals: each battle won against a rival’s member earns renown. Only an alliance’s leader makes pacts and names rivals.</p>
      <p>A computer nation joins when its affinity with you is ${ALLY_MIN} or more out of 100. Affinity compares civil rights, the economy and political freedom, adjusted by your cabinet and your goodwill. If your values drift apart and affinity falls below ${ALLY_MIN-10}, it leaves. Two computer blocs, ${list(blocs)}, join no other alliance.</p>`,
    spies:`<p>You have ${agentsMax({})} named agents, ${agentsMax({})+1} with a Foreign Intelligence Service and more from the bureau’s recruitment office. Each mission uses one, which rests ${mins(AGENT_MS)} afterwards; a scout and an experienced agent roll higher. One caught is held abroad for a few hours.</p>
      <p>Your agent rolls a twenty-sided die. High science and education add up to 2, and a Foreign Intelligence Service adds 2. Their Counter-Intelligence Bureau takes off 2, mass surveillance 1 and strong security forces 1. A natural 1 is always caught and a natural 20 is always a masterstroke.</p>
      <dl class="help-tbl">${INTEL_TABLE.map(([r,l,k])=>`<div><dt>${r}</dt><dd><b>${l}.</b> ${INTEL_FX[k]}</dd></div>`).join('')}</dl>
      <p>Spying on an ally costs 2 goodwill even when it works.</p>${G(go('intel','Send a spy'))}`,
    exp:`<p>There are ${SITE_MAX} rumoured sites scattered over the map: waterfalls, ruins, wrecks and stranger things. You can send one expedition at a time to a site within ${EXP_RANGE} hexes of your land (${EXP_RANGE+15} with a Blue-Water Navy). It costs food and oil, and the further it goes, the more it costs and the longer it takes.</p>
      <p>The expedition rolls a twenty-sided die against the site’s difficulty, from ${Math.min(...dcs)} on farmland to ${Math.max(...dcs)} on mountains. Science, education, a genius in the cabinet and earlier traces help, as do mountain troops in high country and a navy on islets; foreign soil and long journeys hurt.</p>
      <dl class="help-tbl">${EXP_TABLE.map(([r,l])=>`<div><dt>${r}</dt><dd>${l}</dd></div>`).join('')}</dl>
      <p>The first nation to make a discovery names the site and gains its rewards, and a follow-up edict may come of it. A remarkable discovery gives half as much again and a bonus land credit. Exploring a site on another nation’s land costs goodwill with it.</p>${G(go('explore','Open expeditions'))}`,
    games:`<p>Every week the nations of ${REGION} meet at the Meridian Games in ${num(gmDrawN(edOf(Date.now()))+1)} events: the host’s national sport and ${num(gmDrawN(edOf(Date.now())))} more drawn for that week, from ${num(gmPool(edOf(Date.now())).length)} in all. Your team enters automatically whenever you make a decision during the week.</p>
      <p>Scores come from your census figures, your Minister of Culture and Sport, your buildings and luck on the day. Focus your training on one event for ${FOCUS_BONUS} more points, and book up to ${num(TRAIN_MAX)} training sessions a week at ${num(TRAIN_PTS)} points each, paid for in the materials each event needs. On the day itself every event adds a roll that nobody sees until the Games end: play safe and it hardly moves, go for broke and it can swing ${num(GTAC.b.d)} points either way. Medals lift happiness, and gold medals culture too.</p>
      <p>Each week opens with the host’s ceremony: its flag, its motto and a mascot it chooses. A nation at war with the host stays home, and any nation may boycott a host’s Games: it wins nothing that week, and every nation that stays away costs the host part of the tourism hosting brings.</p>
      ${typeof GAMES_V4==='number'?`<p>Every event also has a skill drill: “Improve your team’s skill” opens a game of about ten seconds, and the best of ${num(G4_TRIES)} runs a week adds up to ${num(G4_SK_MAX)} points. You can send fans to cheer another team (+${G4_CHEER_PTS} in one event, ${num(G4_CHEER_MAX)} a week), or play one dirty trick a week on a rival (−${G4_TRICK_PTS} in one event, revealed when the Games end), though one trick in ${num(G4_TRICK_ODDS)} is found out and costs your own team instead. Last place in an event wins the wooden spoon. Each week also holds a novelty event, chosen by the region’s vote, that counts for no medals: its winner takes the Novelty Cup. Three spoons or three cups earn a title.</p>`:''}
      ${typeof g5On==='function'&&g5On(edOf(Date.now()))?`<p>Your team’s best score in each event is kept: beat it and your people are happier. The Underdog medal goes each week to the team from the smaller half of the nations that finishes furthest above its size.</p>`:''}
      <p>From ${fp('host')} people you can bid to host next week’s Games for ${cost(BID_COST)}, returned if you lose. The strongest bid wins${typeof C3_RAISE_MAX==='number'?`; you can raise your bid up to ${num(C3_RAISE_MAX)} times, or withdraw it, though the committee keeps part of the stake`:''}. The winning bid may swap one of the ${num(gmDrawN(edOf(Date.now())+1))} drawn events for another. The host’s team scores ${HOST_BONUS} more in every event, and hosting brings tourism, culture and happiness at a small cost to incomes.${typeof g5On==='function'&&g5On(edOf(Date.now())+1)?` Two allies can bid together: one asks on the Games page and the other agrees. Their strengths are added, and if they win they share the home points, the crowds and the cost; the Games are held in the capital of the stronger bidder.`:''} Enhanced Sport makes your team score 10% more, but one Games in four it is disqualified.</p>${typeof GSP_MIN==='number'?`<p>With gold bars you can also sponsor next week’s Games: offer ${num(GSP_MIN)} bars or more and name one event the draw does not hold. The biggest offer when the week begins wins: its flag and name head the Games page all week, and its event joins the programme. The winner’s bars are spent; every other offer comes back in full.</p>`:''}${G(go('games','Open the Games'))}`,
    navy:`<p>A Blue-Water Navy is a policy. With it your troops cross the sea without losing strength, and your explorers travel 15 hexes further and do better on remote islets. It comes from edicts: coastal nations meet them most often${navy.length?`, among them ${list(navy)}`:''}${lake?', and even a landlocked nation may be offered a fleet on its lakes':''}. Coastal Batteries, from similar edicts, make your coastal hexes 25% harder to take.</p>`,
    cab:`<p>Seven ministers run your departments. Each has a skill from 1 to 5, one or two traits and a loyalty score. Skill above 3 helps their department and skill below 3 hurts it: the economy, the army, affinity with computer nations, your defences, building speed, growth or Games scores. Traits add quirks.</p>
      <p>Loyalty rises and falls with the edicts you decide and the ministers you sack. Below 20 a minister is plotting: their skill counts half, and every ${hrs(RESIGN_SLOT)} there is a one-in-five chance they resign. You can replace a minister on the Government page once every ${hrs(SACK_MS)}, but sacking upsets the rest of the cabinet.</p>
      <p>Everyone grows a year older every ${yrDays} days. Ministers retire at ${RETIRE_MIN} and your leader at ${RETIRE_LEADER}. From ${SUCCESSION_AGE}, edicts about the succession arrive more and more often.</p>
      <p>On the Government page you can also act by decree, paid for from your mandate, which refills with approval: repeal a policy, bring back one that went in the last week, shift the budget, reassure a wavering minister, or, under Government Actions, order a parade, once a week, for 30% of a day’s food, oil and goods: it lifts the mood of every city for three days and takes the weariness of war off the nation. A different minister brings a short briefing there every day.</p>${G(go('government','Open the Government page'))}`,
    npc:`<p>${Num(npcsUp(null).length)} computer-run nations share ${REGION}. Each passes one law a day, choosing what suits its founding character, then drifts 12% of the way back to that character, so its values stay recognisable.</p>
      <p>They have half the people their founding papers promised and hold half the land those people would give a player, so most of the map is left free for players. They grow slowly, trade when the terms suit them and answer your letters within a minute or two. A hawkish one may declare war on a hostile neighbour every ${hrs(WAR_SLOT)}, offers peace after a day or two of fighting, and leaves your alliance if your values drift apart. A player can end one for good by taking its capital: see <button type="button" class="linkish" data-act="help-open" data-k="war">War</button>.</p>`,
    track:`<p>The bell lists what happened while you were away: wars, peace offers, trade, messages, finished buildings, milestones and changes in your cabinet. Standing items, such as land credits to spend, stay at the top until they are dealt with, but count as new only until you have seen them.</p>
      <p>The World map can make a poster of your nation: your land with its cities, roads and rivers, under your name, flag and arms, in three looks and three shapes (a fourth look, Blueprint, comes with the Cartographer’s Pack in the Shop, and three more, Chancery, Engraved and Watercolour, with the Chancery Club; any of them can be tried here first). Members of the Club can also save a picture at print size, six times the sheet at 300 dots to the inch. It shows your land as others see it, with any finish or border line you wear. Use the Poster button in the map’s tools, or the picture button among the map’s controls. The picture is made in your browser and saved to your device, to keep or to share.</p>
      <p>The Region page has six tabs: an overview of ${REGION} (its Assembly, its Great Statue, its leading nations, its wars and the nations new this week, each with a welcome letter to send), every nation in it with a quick look at each, its happenings, its message board, where you can reply to a message or react to it, its alliances, with the way to join one, and Invite, with a link to bring friends. A reply to one of your messages rings the bell. Statistics keeps your nation’s history, its factbook and hundreds of figures.</p>`
  };
  const SECS=helpSecList();for(const h of HELP_EXT){try{body[h.k]=h.body(n);}catch(e){body[h.k]='';}}
  /* the page itself (chapters, folding, search, links, glossary, "for you now"): helpPage, near the end of the script */
  return helpPage(n,body,SECS);
}
/*@lazy-end*/
/* the guide draws its own headings once its file is in (helpPage); until then, the page's name */
function helpView(){
  return `${LZ.mods.help?'':'<header class="vh"><p class="eyebrow">Office of Public Information</p><h1>How to play</h1></header>'}<div class="help">${helpBody(S.nation)}</div>`;
}
function foundHelpView(){
  return `<div class="found"><header class="found-head"><span class="wordmark">Edictum</span><span class="brand-sub">A nation simulator · Region of ${REGION}</span></header>
    <button class="back" data-act="found-help-close">← Back to founding your nation</button>
    ${LZ.mods.help?'':'<header class="vh"><p class="eyebrow">Office of Public Information</p><h1>How to play</h1></header>'}
    <div class="help">${helpBody(null)}</div>
    <div class="row" style="margin-top:36px"><button class="btn" data-act="found-help-close">Found your nation</button></div></div>`;
}

/* Toasts queue up and let taps through. Each stays long enough to read (about 200 words a minute);
   when others are waiting it moves on once it has been read. */
const TOASTQ={q:[],cur:null,t:null};
/* a light burst of confetti for a toast worth celebrating, toast({m, cf:1}); none under reduced motion */
function toastConfetti(){
  const C=['var(--accent)','var(--stamp)','#e2b23a','#4f9d69','#d0644a','#5b7fc7'];let h='';
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2+0.3*Math.sin(i*7.1),r=50+(i*37)%50;
    h+=`<i style="--x:${Math.round(Math.cos(a)*r*1.7)}px;--y:${Math.round(-Math.abs(Math.sin(a))*r-24)}px;--r:${(i*83)%360}deg;--d:${(i%6)*35}ms;--c:${C[i%C.length]}"></i>`;}
  return '<span class="toast-cf" aria-hidden="true">'+h+'</span>';
}
function toastEl(){let el=document.getElementById('toast');if(!el){el=document.createElement('div');el.id='toast';el.className='toast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');el.hidden=true;document.body.appendChild(el);}return el;}
function toastNext(){
  clearTimeout(TOASTQ.t);const el=toastEl(),now=Date.now(),c=TOASTQ.cur;
  if(c){if(el.matches(':hover,:focus-within')){TOASTQ.t=setTimeout(toastNext,250);return;}const end=c.at+(TOASTQ.q.length?c.min:c.full);if(now<end){TOASTQ.t=setTimeout(toastNext,end-now);return;}TOASTQ.cur=null;}
  if(!TOASTQ.q.length){el.hidden=true;el.classList.remove('more');return;}
  const item=TOASTQ.q.shift(),m=item.m,w=m.split(/\s+/).length,go=item.go&&item.go.v?item.go:null;
  /* a toast with a button of its own (go: {v: page, l: label}) stays at least ten seconds, so there is time to use it */
  TOASTQ.cur={m,links:item.links,act:item.act,c:item.c,at:now,min:clamp(1200+w*300,2500,8000),full:Math.max(go||item.act?10000:0,clamp(2000+w*330,4000,12000))};
  el.innerHTML='<span>'+esc(m)+'</span>'+rewardLinksHTML(item.links)+(go?`<button type="button" class="toast-go" data-act="go" data-v="${esc(go.v)}">${esc(go.l||'Open')} →</button>`:'')+(item.act?`<button type="button" class="toast-go" data-act="${esc(item.act.a)}">${esc(item.act.l||'OK')}</button>`:'')+(item.cf?toastConfetti():'')
    +'<button type="button" class="toast-x" data-act="toast-x" aria-label="Close this notice"><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>';
  el.classList.toggle('more',TOASTQ.q.length>0);el.hidden=false;
  TOASTQ.t=setTimeout(toastNext,TOASTQ.q.length?TOASTQ.cur.min:TOASTQ.cur.full);
}
/* the close button ends the toast at once (the next one waiting shows); a toast's own button ends it as it goes
   (both in the page's click handler: data-act toast-x, and go from inside #toast) */
/* a notice that goes ahead of those still waiting, which it replaces: the nation they were about is gone from this
   browser (a moderator removed it, or it was dissolved on another device). Behind a few of them it waited ten seconds
   and more, seen in the admin suite on 27 Nov 2026. */
function toastFirst(msg){TOASTQ.q.length=0;TOASTQ.cur=null;toast(msg);}
function toastClose(){
  clearTimeout(TOASTQ.t);TOASTQ.cur=null;const el=toastEl(),ae=document.activeElement;
  if(ae&&el.contains(ae))try{ae.blur();}catch(e){}
  toastNext();
}

/* The bell: a standing item counts as new until the bell has been opened while it showed, and
   again once it changes (more credits, a new offer, another expedition home). */
function pinSig(x){const n=S.nation;return String(hash(x.k+'|'+x.txt+(x.k==='exp'&&n&&n.exp?'|'+n.exp.t1:'')).toString(36));}
function pinNew(n,pin){const seen=new Set((n&&n.bellSeen)||[]);return pin.filter(x=>!seen.has(pinSig(x)));}
NORM_HOOKS.push((n,d)=>{
  if(Array.isArray(d.bellSeen)){const a=d.bellSeen.filter(v=>typeof v==='string'&&v.length>0&&v.length<=12).slice(-20);if(a.length)n.bellSeen=a;}
  if(typeof d.rpAt==='number'&&isFinite(d.rpAt)&&d.rpAt>0)n.rpAt=Math.min(d.rpAt,Date.now()+DAY);
  if(Number.isInteger(d.rsk)&&d.rsk>0)n.rsk=d.rsk;
});
Object.assign(NOTIF_K,{resign:'Cabinet'});

/* Repealing a policy by decree, paid for from the mandate (the Government page, GV), with a little happiness and
   political freedom for overruling parliament. n.rpAt still marks the last decree: the tutorial's task reads it. */
const REPEAL_FX={happy:-1,pol:-1};
function repealIntro(n){
  const now=Date.now(),c=mdCost(n,'repeal'),w=mdWait(n,'repeal',now);
  return `<p class="hint pol-intro">Edicts enact and repeal most policies, but you can also repeal one by decree, paid for from your mandate: ${c} points, plus 1 happiness and 1 political freedom for overruling parliament. You have ${mdFmt(mdNow(n,now))} of ${mdCap(n)}${w?`, enough for a repeal in ${fmtDur(w)}`:''}.</p>${S.govMsg?`<p class="war-msg" role="status">${esc(S.govMsg)}</p>`:''}`;
}
function repealCtl(k){
  const n=S.nation;if(!n||!n.policies[k])return '';
  const c=mdCost(n,'repeal');
  if(S.repealAsk===k){
    const crown=k==='monarchy'&&(MONARCH_PRE.includes(stateBase(n))||MONARCH_LEADER.test(n.leader||''))?' The crown goes with it: your nation becomes a republic.':'';
    return `<div class="pol-conf"><p><b>Repeal ${esc(POLICIES[k][0])} by decree?</b> It costs ${c} mandate, 1 happiness and 1 political freedom${mdOne(n)?', and 1 more political freedom under one-person rule':''}. You can bring it back by decree within a week.${crown}</p><div class="row"><button class="btn danger solid small-btn" data-act="pol-repeal" data-k="${esc(k)}">Repeal it</button><button class="btn ghost small-btn" data-act="pol-repeal-no">Keep it</button></div></div>`;
  }
  const ok=mdOk(n,'repeal');
  return `<button class="linkish small pol-x" data-act="pol-repeal-ask" data-k="${esc(k)}" aria-label="Repeal ${esc(POLICIES[k][0])}, for ${c} mandate"${ok?'':` disabled title="${esc(mdShort(n,'repeal'))}"`}>Repeal… ${gvCost(c)}</button>`;
}
function repealPolicy(k){
  const now=Date.now(),n0=S.nation;if(!n0||!POLICIES[k]||!n0.policies[k])return;
  if(!mdOk(n0,'repeal',now)){S.repealAsk=null;S.govMsg=mdShort(n0,'repeal',now);render();return;}
  const n=clone(n0),pre=n.pretitle,lead=n.leader;
  gvDecree(n);mdSpend(n,'repeal',now);applyEffects(n,{p:{[k]:0}});applyEffects(n,REPEAL_FX);n.rpAt=now;
  n.log.unshift({t:now,k:'repeal',a:k,b:POLICIES[k][0]});n.log=n.log.slice(0,60);
  GV_SRC='d';commit(n);S.repealAsk=null;
  const crown=pre!==S.nation.pretitle||lead!==S.nation.leader?` ${S.nation.name} is now ${theName(S.nation)}, led by its ${S.nation.leader}.`:'';
  S.govMsg=`${POLICIES[k][0]} has been repealed by decree. Happiness and political freedom fell by 1.${crown}`;
  render();toast(`${POLICIES[k][0]} repealed.${crown}`);
}

/* Loyalty: a plotting minister (below 20) may resign. Every six hours a seeded roll decides; missed
   slots (up to two days) are caught up at the next commit, so how often a player saves does not
   matter. The resignation is dated when the player next acts, so the bell shows it as new. */
const RESIGN_SLOT=6*3600e3,RESIGN_P=20;
function resignTick(n,now){
  const out=[];if(!n||!n.name||n.npc||!n.cab)return out;
  const cur=Math.floor(now/RESIGN_SLOT);
  if(!Number.isInteger(n.rsk)||n.rsk>cur){n.rsk=cur;return out;}
  for(let k=Math.max(n.rsk+1,cur-7);k<=cur;k++){
    const ts=k*RESIGN_SLOT+hash(n.seed+':rslot:'+k)%RESIGN_SLOT;if(ts>now)break;n.rsk=k;
    for(const pf of PF_KEYS){
      const m=n.cab[pf];if(!m||m.lo>=20||(m.t||0)>ts)continue;
      if(rng(hash(n.seed+':resign:'+pf+':'+m.nm+':'+k))()*100>=RESIGN_P)continue;
      const rep=nextMinister(n,now);appointMinister(n,pf,rep,now);
      n.log.unshift({t:now,k:'resign',a:PF[pf][2],b:m.nm,fx:rep.nm});
      out.push(`${m.nm} has resigned as ${PF[pf][2]}, complaining that nobody listens. ${rep.nm} takes over.`);
    }
  }
  if(out.length)n.log=n.log.slice(0,60);
  return out;
}

/* Names for a new nation, and what its people are called. Quick Found (29 November 2026): seven times in ten a name from
   NAME_IDEAS, otherwise one built in a style of its own (NAME_STYLES: a start, sometimes a middle, an ending), so a press of
   Regenerate can turn up a Latin-sounding republic, a Nordic holm, an English dale, a Slavic, Iberian or desert name. Every
   name passes nameOk: five to eleven letters, no three consonants together but the easy pairs (nd, st, th…), no doubled
   consonant but ll, nn, rr and ss, no three vowels together, no v before a consonant, no stutter (arar, eshesh). Before then the doubled-consonant
   test also caught "oo", so Estmoor and Eldermoor never came up. */
const NAME_PARTS={a:['Ar','Bel','Cor','Dar','El','Est','Fal','Gal','Hal','Is','Kes','Lun','Mar','Nor','Os','Pal','Quel','Ros','Sel','Tir','Val','Ves','Al','Bran','Cal','Dor','Hel','Mor','Tor','Ver','Sor','Lis','Gar','Thal','Wen'],b:['','','','an','en','in','ar','er','or','al','el','ov','am','ev','iv','ad'],c:['ia','ania','avia','oria','ova','ara','enna','alia','ica','mark','moor','vale','dal','heim','burg','land','ford','stan','und','mere','hold','wick']};
const NAME_STYLES=[
  {k:'latin',w:3,s:['Al','Am','Ar','Ast','Bal','Bel','Cal','Cas','Cor','Dal','Del','Dor','El','Es','Fal','Fer','Gal','Gil','Hal','Il','Is','Lan','Lor','Lu','Mal','Mar','Mir','Mon','Nal','Ner','Or','Pal','Quel','Rav','Rom','Sal','San','Ser','Sol','Tar','Tes','Tor','Val','Vel','Ver','Vin','Zar','Zel'],
   m:['','','','a','e','i','o','an','en','ar','er','or','av','ev'],e:['ia','oria','aria','ara','ora','essa','ella','enza','ina','ine','ira','anda','anta','era','is','aris','avel','andel','ena','ane','antis','ossa','ura','eth']},
  {k:'nordic',w:2,s:['Ald','Ask','Dal','Eld','Esk','Fjall','Gard','Hald','Hjal','Is','Jar','Kald','Kjell','Lod','Mard','Nor','Ost','Rim','Rusk','Skal','Skar','Sund','Svald','Tind','Torm','Ulf','Varg','Vest','Hel','Ger','Sig','Bryn'],
   m:['','','','e','a','en','er','ar'],e:['heim','holm','mark','vik','gard','lund','stad','sund','dal','berg','land','by','strand']},
  {k:'english',w:2,s:['Ash','Amber','Barrow','Black','Bracken','Briar','Candle','Cinder','Crag','Crow','Dun','Dove','East','Elder','Ember','Fallow','Farrow','Fen','Fox','Glen','Gray','Green','Gull','Hallow','Harrow','Heron','Ivor','Lark','Low','Mallow','Marrow','Meadow','Mist','Oak','Pine','Rain','Raven','Red','Ridge','Rowan','Sable','Sedge','Shale','Silver','Sparrow','Star','Still','Stone','Tallow','Thistle','Timber','Under','Weald','Wend','West','Wild','Willow','Wolven','Yew','Wren'],
   m:[''],e:['mere','dale','hold','hallow','wold','haven','wick','fen','mark','holt','ford','field','gate','moor','well','ton','combe','crest']},
  {k:'slavic',w:1,s:['Bel','Bor','Czer','Dra','Dre','Gor','Kal','Kaz','Kras','Les','Lud','Mil','Mor','Nov','Pel','Rad','Rod','Sev','Stav','Svet','Tar','Tom','Vel','Vol','Yar','Zal','Zel','Zor','Zven'],
   m:['','a','o','i','e','en','in','ar','ov'],e:['ova','ava','ina','ena','ka','ska','anka','enka','ira','esna','ara','ana','ograd','ovar','ania']},
  {k:'iberian',w:1,s:['Al','Alc','Alm','And','Bar','Bel','Car','Cas','Cord','Est','Fuen','Gal','Lor','Mar','Mont','Nav','Ner','Pal','Per','Port','Rio','Sant','Ser','Sol','Tor','Val','Ver','Zam'],
   m:['','a','e','o','av','er','en'],e:['ada','era','ela','ella','ora','oza','anza','enza','al','ena','ana','asca','ira','illa','eda','aro']},
  {k:'desert',w:1,s:['Akh','Am','Az','Bask','Dhal','Esh','Ghaz','Ish','Jhan','Kald','Kham','Kesh','Mar','Nad','Qad','Rah','Sah','Sam','Shar','Tah','Tam','Taz','Ush','Zaf','Zahr','Zanz'],
   m:['','','a','i','ar','an','ir'],e:['ara','ira','ar','an','in','andar','arra','ur','ah','azir','arind','abad','esh']},
  {k:'classic',w:1}
];
const NAME_W=NAME_STYLES.reduce((s,x)=>s+x.w,0);
/* the rules every name meets (see above) */
function nameOk(nm){
  return !(nm.length<5||nm.length>11||/[^aeiou]{3}/i.test(nm.replace(/(nd|rk|rg|ld|st|nt|rd|th|ck|ll|nn|rr)/gi,'x'))||/([bcdfghjkmpqtvwxyz])\1/i.test(nm)||/[aeiou]{3}/i.test(nm)||/v[^aeiou]/i.test(nm)||/([a-z]{2,3})\1/i.test(nm));
}
/* one name built in a style: k picks it (by its weight when none is given) */
function nameStyled(k,rand){
  const R=rand||Math.random,pk=a=>a[Math.floor(R()*a.length)];
  let st=k?NAME_STYLES.find(x=>x.k===k):null;if(!st){let x=R()*NAME_W;for(const y of NAME_STYLES){x-=y.w;if(x<0){st=y;break;}}st=st||NAME_STYLES[0];}
  const join=(a,b)=>/[aeiou]$/i.test(a)&&/^[aeiou]/i.test(b)?a.slice(0,-1)+b:a+b;
  let nm;
  if(st.k==='classic'){const P=NAME_PARTS;nm=join(pk(P.a)+pk(P.b),pk(P.c));}
  else nm=join(join(pk(st.s),pk(st.m)),pk(st.e));
  nm=nm.replace(/(.)\1\1/gi,'$1$1');
  return nm.charAt(0).toUpperCase()+nm.slice(1).toLowerCase();
}
function nameIdea(cur){
  const taken=new Set();try{for(const x of allNations())taken.add(x.n.name.toLowerCase());}catch(e){}
  try{for(const x of NPC_NATIONS)taken.add(String(x.name).toLowerCase());}catch(e){}
  if(cur)taken.add(String(cur).toLowerCase());
  for(let k=0;k<80;k++){
    const nm=Math.random()<0.7?NAME_IDEAS[Math.floor(Math.random()*NAME_IDEAS.length)]:nameStyled();
    if(!nameOk(nm)||taken.has(nm.toLowerCase()))continue;
    return nm;
  }
  return NAME_IDEAS.find(x=>!taken.has(x.toLowerCase()))||NAME_IDEAS[0];
}
/* Regenerate draws a type of state too, unless the visitor picked one (ptAuto false): the common ones more often */
const PT_DRAW=[['Republic',6],['Kingdom',4],['Commonwealth',2],['Federation',2],['Grand Duchy',1.5],['Principality',1.5],['Free Land',1],['Empire',1],['Democratic Republic',1],['People’s Republic',1],['Most Serene Republic',1],['Dominion',1],['Confederacy',1],['Sultanate',1],['Queendom',1],['Holy Empire',0.5],['United States',0.5],['Protectorate',0.5],['Theocracy',0.5],['Borough',0.5],['Colony',0.5]];
function ptDraw(cur,rand){const R=rand||Math.random,L=PT_DRAW.filter(p=>p[0]!==cur&&PRETITLES.includes(p[0])),W=L.reduce((s,p)=>s+p[1],0);let x=R()*W;for(const p of L){x-=p[1];if(x<0)return p[0];}return L[0]?L[0][0]:'Republic';}

/* clicks for the pieces above */
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;
  const a=el.dataset.act;
  if(a==='go'||a==='nt-go'||a==='visit'){S.repealAsk=null;S.govMsg='';return;}
  if(a==='help-to'){e.preventDefault();helpGo(el.dataset.id);return;}
  if(a==='found-help'){supReset();location.hash='#help';return;}
  if(a==='found-help-close'){S.foundHelp=false;try{history.pushState(null,'',location.pathname+location.search);}catch(e){}render();window.scrollTo(0,0);return;}
  if(a==='pol-repeal-ask'){S.repealAsk=el.dataset.k;S.govMsg='';render();const b=document.querySelector('.pol-conf .btn.danger');if(b)b.focus({preventScroll:true});return;}
  if(a==='pol-repeal-no'){const k=S.repealAsk;S.repealAsk=null;render();const b=document.querySelector(`[data-act="pol-repeal-ask"][data-k="${k}"]`);if(b)b.focus({preventScroll:true});return;}
  if(a==='pol-repeal'){repealPolicy(el.dataset.k);return;}
});


/* ───────── land per person ───────── */
/* Milestones used to pay as much land again as population does, so players held about twice the land of
   computer nations of the same size. Milestones a nation had already reached when this changed (n.mlk)
   keep their old credits; later ones pay the smaller amounts below. No held land or credit is lost. */
const MILE_NEW=[0,1,1,1,1,1,1,1,1,2,2,2,3,3,4,5];
function mileCredit(n,i){const m=MILESTONES[i];if(!m)return 0;return n&&typeof n.mlk==='number'&&i>=n.mlk?MILE_NEW[i]:m.c;}
NORM_HOOKS.push((n,d)=>{if(Number.isInteger(d.mlk)&&d.mlk>=0&&d.mlk<=MILESTONES.length)n.mlk=d.mlk;else n.mlk=milesReached(popNow(n)).length;});

/* ───────── the tally: what a nation has done, over its whole life ───────── */
/* The event log keeps 60 entries and other lists are capped too, so lifetime counts are kept apart.
   At every commit the new record is compared with the one before it (S.nation) and anything new is
   counted. n.tly holds counts, n.tlf the first time each key happened, and n.tlx the lowest and highest
   value each census figure has reached. A record without a tally is counted from what it still holds. */
const TALLY_MAX=900,TALLY_TARGET_KINDS=new Set(['war','conq','lost','peace','trade','aladmit','caught','cede','hand','take','shared','reply','npcwar','tradeend','incident']);
function tallyOf(n,k){return (n&&n.tly&&n.tly[k])||0;}
/* an edict that involves a neighbour: one that needs one (nbx, worked out from its text and effects) or a migration edict */
function nbIssue(is){return !!is&&(!!is.nbx||!!is.mx);}
function tallyFirst(n,k){return (n&&n.tlf&&n.tlf[k])||0;}
function tallyRange(n,k){const r=n&&n.tlx&&n.tlx[k];return r?{min:r[0],max:r[1]}:{min:n&&n.s?n.s[k]:0,max:n&&n.s?n.s[k]:0};}
/* the entries of the event log and the Regional Assembly's outcomes that n has and old has not */
function tallyNews(n,old,bump){
  const sigs=(arr,f)=>new Set((arr||[]).map(f));
  /* the event log */
  const lsig=l=>l.t+'|'+l.k+'|'+(l.a||'')+'|'+(l.b||'')+'|'+(l.fx||''),oldL=sigs(old&&old.log,lsig);
  for(const l of n.log||[]){if(oldL.has(lsig(l)))continue;bump('log:'+l.k,l.t);if(TALLY_TARGET_KINDS.has(l.k)&&l.a)bump(l.k+':'+l.a,l.t);}
  /* the Regional Assembly: sessions on record, the player's own motions passed, terms as Delegate */
  {const hs=h=>h.r+'|'+h.c,oh=sigs(old&&old.asm&&old.asm.h,hs),me=myId();
   for(const h of (n.asm&&n.asm.h)||[]){if(oh.has(hs(h)))continue;bump('asm:res',h.f);if(h.ok&&h.by===me)bump('asm:mine',h.f);
     if(h.mv!==undefined&&!h.mb){bump('asm:vote',h.f);if(h.mx)bump('asm:why',h.f);if(h.ok&&h.mv===-1)bump('asm:opp',h.f);}if(h.ok&&h.rp&&h.by===me)bump('asm:rep',h.f);
     if(h.ok&&h.tg&&asmTg(h.cat)){const c=asmTg(h.cat)==='c';if(h.tg===me)bump(c?'asm:lau':'asm:cen',h.f);if(h.by===me)bump(c?'asm:prs':'asm:reb',h.f);}}
   const ds=d=>d.t+'|'+d.r,od=sigs(old&&old.asm&&old.asm.d,ds);for(const d of (n.asm&&n.asm.d)||[])if(d.on&&!od.has(ds(d)))bump('asm:del',d.t);}
}
/* What the save hooks (COMMIT_HOOKS) write comes after tallyScan: the Assembly's outcomes, a phase of a wonder, sanctions
   lifted by a peace. At the next save it was already in the record before it, so none of it ever counted: until 29 Dec 2026
   every asm: count stayed at 0 (VIT-E37OH). commit() therefore notes what is there before the hooks run (tallyMark) and
   counts what they added (tallyLate). */
function tallyMark(n,now){
  tallyCaught(n,now);const a=n.asm||{};
  return {log:(n.log||[]).slice(),asm:{h:(a.h||[]).slice(),d:(a.d||[]).slice()}};
}
function tallyLate(n,was,now){tallyNews(n,was,(k,t)=>gbBump(n,k,1,t||now));}
/* once: what the record still shows of what went uncounted (its last 60 entries, its last ten sessions). A count is
   raised to that, never added to, so nothing is counted twice */
function tallyCaught(n,now){
  if(n.tly['fix:hk'])return;
  const C={},F={};tallyNews(n,null,(k,t)=>{C[k]=(C[k]||0)+1;F[k]=Math.min(F[k]||Infinity,t||now);});
  for(const k of Object.keys(C)){const d=C[k]-tallyOf(n,k);if(d>0)gbBump(n,k,d,F[k]);}
  gbBump(n,'fix:hk',1,now);
}
function tallyScan(n,old,now){
  if(!n||n.npc||!n.name)return;
  const fresh=!n.tly||typeof n.tly!=='object';
  if(fresh){n.tly={};n.tlf={};n.tlx={};old=null;}
  const T=n.tly,F=n.tlf,bump=(k,t,by)=>{if(Object.keys(T).length>=TALLY_MAX&&!(k in T))return;T[k]=(T[k]||0)+(by||1);if(!F[k])F[k]=t||now;};
  const put=(k,v)=>{if(Object.keys(T).length>=TALLY_MAX&&!(k in T))return;T[k]=v;};   /* a running count (a streak), set rather than added to */
  const sigs=(arr,f)=>new Set((arr||[]).map(f));
  tallyNews(n,old,bump);
  /* decisions, by topic */
  const asig=a=>a.t+'|'+a.id,oldA=sigs(old&&old.answered,asig);
  for(const a of n.answered||[]){if(oldA.has(asig(a)))continue;const is=ISSUE_BY_ID[a.id];const isp=/^(pgt|fwk|scd)-/.test(a.id)?a.id.slice(0,3):'';if(a.o<0){bump('dismiss',a.t);if(isp==='scd')bump('dismiss:scd',a.t);continue;}bump('iss',a.t);if(isp)bump('isp:'+isp,a.t);{const d=new Date(a.t);if(d.getMonth()===0&&d.getDate()===1)bump('iss:ny',a.t);}if(is){bump('iss:'+is.c,a.t);if(is.fo)bump('iss:chain',a.t);if(nbIssue(is))bump('iss:nb',a.t);crsTally(a,is,old,T,bump,put);}}
  /* until 23 Nov 2026 only the migration edicts counted as involving a neighbour (the test read is.nb, which no edict
     has): once, the neighbour edicts still among the last 80 decisions are counted, after the new ones above so none
     is counted twice */
  if(!T['fix:nb']){put('fix:nb',1);const k=(n.answered||[]).filter(a=>a&&a.o>=0&&nbIssue(ISSUE_BY_ID[a.id])).length;if(k>(T['iss:nb']||0)){put('iss:nb',k);if(!F['iss:nb'])F['iss:nb']=now;}}
  /* spies */
  const isig=r=>r.t+'|'+r.tg+'|'+r.k,oldI=sigs(old&&old.intel,isig);
  for(const r of n.intel||[]){if(oldI.has(isig(r)))continue;bump('spy',r.t);bump('spy:'+r.k,r.t);}
  /* expeditions */
  const dsig=e=>e.t+'|'+e.s+'|'+e.o,oldD=sigs(old&&old.disc,dsig);
  for(const e of n.disc||[]){if(oldD.has(dsig(e)))continue;bump('exp',e.t);bump('exp:'+e.o,e.t);const st=SITES[e.s];if(st&&(e.o==='found'||e.o==='great')){bump('site:'+st.k,e.t);if(e.f)bump('first:'+st.k,e.t);if(e.f)bump('first',e.t);}}
  /* letters sent */
  const msig=m=>m.t+'|'+m.w,oldM=sigs((old&&old.dm||[]).filter(m=>!m.i),msig);
  for(const m of n.dm||[]){if(m.i||oldM.has(msig(m)))continue;bump('dm',m.t);bump('dm:'+m.w,m.t);}
  /* trade offers made */
  const oldX=sigs(old&&old.deals,x=>x.id),oldW=new Map(((old&&old.deals)||[]).map(x=>[x.id,x.w]));
  for(const x of n.deals||[]){if(oldX.has(x.id)){if(oldW.get(x.id)===TR_OPEN&&x.w&&x.w!==TR_OPEN)bump('deal:'+x.w,x.t);continue;}bump(x.a?'dealok':'deal',x.t);if(x.w&&x.w!==TR_OPEN)bump('deal:'+x.w,x.t);}
  /* land claimed, won and lost */
  const csig=e=>e.t+'|'+e.c,oldC=sigs(old&&old.claims,csig),oldQ=sigs(old&&old.conq,csig);
  for(const e of n.claims||[])if(!oldC.has(csig(e)))bump('claim',e.t);
  for(const e of n.conq||[])if(!oldQ.has(csig(e)))bump(e.n?'lostc':'conq',e.t);
  const rsig=e=>e.t+'|'+e.c,oldR=sigs(old&&old.rec,rsig);
  for(const e of n.rec||[])if(!oldR.has(rsig(e)))bump('rec',e.t);
  /* buildings finished */
  const bdone=(m,at)=>{const s=new Set();for(const c of (m&&m.cities)||[])for(const b of c.b||[])if(b.d<=at)s.add(c.id+'|'+b.k+'|'+b.s);return s;};
  const oldB=bdone(old,old?(old.updatedAt||0):0);
  /* a capital carried through a move or a wake from dormancy (old.mvCap, put back when the nation settles again) was
     counted where it first stood: its city and buildings are not new, though the record before settling had no cities */
  const cap0=old&&old.mvCap&&typeof old.mvCap==='object'?old.mvCap:null;
  if(cap0)for(const b of cap0.b||[])if(b.d<=(old.updatedAt||0))oldB.add(cap0.id+'|'+b.k+'|'+b.s);
  for(const c of n.cities||[])for(const b of c.b||[]){if(b.d>now||oldB.has(c.id+'|'+b.k+'|'+b.s))continue;bump('build',b.d);bump('build:'+b.k,b.d);if(BUILDINGS[b.k]&&BUILDINGS[b.k].w)bump('wonder',b.d);}
  for(const c of n.cities||[])if(!(old&&(old.cities||[]).some(o=>o.id===c.id))&&!(cap0&&cap0.id===c.id))bump('cities',c.t||now);
  /* medals, event by event, worked out once when an edition is claimed */
  const g=n.games,og=old&&old.games;
  if(g&&Array.isArray(g.cl)){const was=new Set((og&&og.cl)||[]);for(const e of g.cl){if(was.has(e))continue;if((entryOf(n,e)||{}).bo&&!gmIsHost(gamesHost(e),myId()))continue;try{const R=gamesResults(e),m=medalsIn(R,myId());const at=edStart(e+1);for(const [ev,i] of m.list)bump('medal:'+ev+':'+['g','s','b'][i],at);if(m.g)bump('medal:g',at,m.g);if(m.s)bump('medal:s',at,m.s);if(m.b)bump('medal:b',at,m.b);bump('games',at);}catch(err){}}}
  /* milestones: the first time each was passed */
  const mr=milesReached(n.pop||0).length;for(let i=0;i<mr;i++)if(!F['mile:'+i]){const l=(n.log||[]).find(l=>l.k==='mile'&&l.a===fmtPopShort(MILESTONES[i].p));F['mile:'+i]=i===0?(n.founded||now):l?l.t:now;T['mile:'+i]=1;}
  /* the lowest and highest each census figure has reached */
  for(const k of STAT_KEYS){const v=Math.round((n.s[k]||0)*10)/10,r=n.tlx[k];n.tlx[k]=r?[Math.min(r[0],v),Math.max(r[1],v)]:[v,v];}
  T.peak=Math.max(T.peak||0,Math.round((n.pop||0)*100)/100);
}
NORM_HOOKS.push((n,d)=>{
  const ok=k=>typeof k==='string'&&k.length>0&&k.length<=60,num=v=>typeof v==='number'&&isFinite(v);
  if(d.tly&&typeof d.tly==='object'){n.tly={};for(const k of Object.keys(d.tly).slice(0,TALLY_MAX))if(ok(k)&&num(d.tly[k]))n.tly[k]=clamp(d.tly[k],0,1e9);}
  if(d.tlf&&typeof d.tlf==='object'){n.tlf={};for(const k of Object.keys(d.tlf).slice(0,TALLY_MAX))if(ok(k)&&num(d.tlf[k]))n.tlf[k]=d.tlf[k];}
  if(d.tlx&&typeof d.tlx==='object'){n.tlx={};for(const k of STAT_KEYS){const r=d.tlx[k];if(Array.isArray(r)&&num(r[0])&&num(r[1]))n.tlx[k]=[clamp(r[0],0,100),clamp(r[1],0,100)];}}
});

/* ───────── hooks for the museum, achievements and customisation ───────── */
/* COMMIT_HOOKS: (n, old, now) => [toast text or {m,links}]   run after the tally, before saving
   NOTIF_SOURCES: (n, now) => [{t,k,kl,txt,go,links?}]   extra bell entries (kl: label when k is not in NOTIF_K)
   HAP_SOURCES: (x, now) => [{t,txt}]             extra Region happenings for a player nation x (txt is HTML)
   HAP_REGION_SOURCES: (now) => [{t,txt}]         happenings for the region as a whole
   NATION_SECTIONS / VISIT_SECTIONS: (x, now) => HTML, on your own Nation page / on another nation's page
   VIEWS_EXT: {view: now => HTML}                 pages of their own (museum, achievements, customise) */
const COMMIT_HOOKS=[],NOTIF_SOURCES=[],HAP_SOURCES=[],HAP_REGION_SOURCES=[],NATION_SECTIONS=[],VISIT_SECTIONS=[],VIEWS_EXT={};
/* a section of another nation's page, under its key in VL_SECS: the order its player chose places it (visitView) */
function vsAdd(k,f){f.vk=k;VISIT_SECTIONS.push(f);return f;}
/* Round 9 hooks
   EXT_PAGES: menu pages drawn by VIEWS_EXT[view] (the Assembly, the Daily Dispatch, Intelligence)
   DISPATCH_SOURCES: (ctx) => [story]   stories for the Daily Dispatch, where ctx = {from, to, now, reg}
     (from/to: the edition's time window in ms, reg: the region id) and a story is
     {t: ms, sec: 'front'|'politics'|'world'|'business'|'crime'|'society'|'sport'|'culture',
      h: 'headline, plain text', b: 'one or two sentences, plain text', who: [nation ids], w: importance 1..10, k: 'unique key'}
   HELP_EXT: [{k, t, body: n => HTML}]   extra sections in How to play */
const EXT_PAGES=['dispatch','assembly','intel','passport'],DISPATCH_SOURCES=[];
/* the guide's code and words are a file of their own (lazy section help, docs/game-source.md): every statement that adds
   to HELP_EXT, HELP_CH or HELP_SUM as the game starts goes with it, from any part, unmarked */
/*@lazy help*/
const HELP_EXT=[];
/*@lazy-end*/
/* Round 10 map hooks
   MAP_LAYERS: [{stage, kinds?, draw: M => void}] drawn inside drawMap, each between g.save() and g.restore():
     'terrain' after the land is painted, before national colours; 'land' after national colours, relief and glyphs, before
     borders; 'over' after borders and outlines, before claim and target marks. These three draw in map units (MAP.cx/cy).
     'screen' in CSS pixels after migration routes, before labels; 'top' in CSS pixels after labels, cities and capitals.
     M = {cv,g,kind,s,ox,oy,w,h,dpr,col,T,x0,x1,y0,y1,byT,byP,byO,useBmp,gl, scr,off (screen stages), boxes ('top')}:
     (gl: the land is drawn by WebGL under this canvas; a 'terrain' layer of the 'main' map must then draw nothing here
     that belongs under the national colours, and be added to game/lazy/mapgl.js instead: docs/map-webgl.md)
     s is pixels per map unit, x0..y1 the visible map box, byT/byP/byO the visible cells by terrain, paint and owner,
     scr(i) a cell's screen position, off(x,y) true when off screen, boxes the label rectangles drawn so far.
     kind is 'main', 'mini', 'found', 'visit' or 'atlas'; use kinds to limit a layer.
   MAP_TERR_COL: [(T, o, kind) => colour|null]   fill colour of nation o (first non-null wins; map lenses)
   MFX_LAYERS: [{build?: (f,T) => void, busy?: (f,rm) => bool, draw: (f,g,t,rm,now) => void}]  the animated overlay canvas,
     redrawn at 30 fps while any layer is busy, paused off screen and in hidden tabs. f = {cv,kind,s,ox,oy,w,h,dpr,col,dk};
     draw in CSS pixels; t is seconds; rm is reduced motion (draw a still frame, never animate). Not on 'mini' maps.
   MAP_CONTROLS: [() => HTML]  toggles and pickers in the map legend, after the day-and-night toggle
   MAP_LEGEND: [() => HTML]    legend entries, at the end of the legend
   MAP_PANEL_TOP / MAP_PANEL: [(ctx) => HTML]  content before / after the map side panel; ctx = {cell, sel}
   MAP_CLICK: [(ctx) => bool]  before the normal handling of a click on a map; ctx = {cv,kind,cell,x,y} (CSS pixels on the canvas).
     Return true to take the click (the side panel and the map are then refreshed).
   MAP_TIP: [(ctx) => {head, sub} | 'text' | null]  hover tip: an object replaces the tip, a string is added to it; ctx as MAP_CLICK
   BATTLE_MODS: [(T, cell, ai, bi) => {att, def, note} | null]  multipliers on one assault; note is a sentence shown with the odds
   EXP_MODS: [(n, si, T) => [[label, modifier], ...]]  extra modifiers on an expedition's d20 roll
   mapOpt(k, def) / setMapOpt(k, v): a map setting kept on this device; setMapOpt redraws the map and its legend */
const MAP_LAYERS=[],MAP_TERR_COL=[],MFX_LAYERS=[],MAP_CONTROLS=[],MAP_LEGEND=[],MAP_PANEL_TOP=[],MAP_PANEL=[],MAP_CLICK=[],MAP_TIP=[],BATTLE_MODS=[],EXP_MODS=[],MAPOPT_MEM={};
function runHtml(list,...a){let out='';for(const f of list){try{out+=f(...a)||'';}catch(e){}}return out;}
function mapOpt(k,def){if(k in MAPOPT_MEM)return MAPOPT_MEM[k];try{const v=localStorage.getItem('statehood.mapopt.'+k);return v==null?def:JSON.parse(v);}catch(e){return def;}}
function setMapOpt(k,v){MAPOPT_MEM[k]=v;try{localStorage.setItem('statehood.mapopt.'+k,JSON.stringify(v));}catch(e){}if(S.view==='map')render();else redrawMaps();}
function mapTerrCol(T,o,kind){for(const h of MAP_TERR_COL){try{const c=h(T,o,kind);if(c)return c;}catch(e){}}return T.list[o].col;}
function runHooks(list,...a){const out=[];for(const h of list){try{const r=h(...a);if(Array.isArray(r))out.push(...r);else if(r)out.push(r);}catch(e){}}return out;}
function extView(v,now){const f=VIEWS_EXT[v];if(f)try{return f(now);}catch(e){return `<div class="empty"><p class="empty-h">This page could not be drawn</p><p>${esc(e.message)}</p></div>`;}
  const nm={museum:'The Museum of Progress',achievements:'Achievements',customise:'Customise',world:'The World',dispatch:'The Daily Dispatch',assembly:'The Regional Assembly',intel:'Intelligence'}[v]||v;
  return `<header class="vh"><p class="eyebrow">Coming soon</p><h1>${esc(nm)}</h1><p>This wing is still being built.</p></header>`;}

/* ───────── unlocks: cosmetics earned through achievements, collections and prestige ───────── */
/* src: 'free' (everyone has it), 'ach' (the reward of exactly one achievement), 'set' (the reward for
   completing exactly one collection set), 'prestige' (reached at an achievement-points threshold),
   'streak' (a day of presence: see the daily desk).
   UNLOCK_SOURCES entries: {earned: n => [ids], how: id => text or null} */
/* the borders round the nation card at the top of a nation page, one for each rank of prestige (ACH_RANKS,
   in the same order), from a plain rule to a crowned prism: [id, name, look, corner piece, nameplate] */
const ID_BD=[['b-plain','Plain rule','plain','',0],['b-double','Double rule','double','',0],['b-ink','Ink brackets','double','br',0],
  ['b-pewter','Pewter','pewter','',0],['b-iron','Riveted iron','iron','rivet',0],
  ['b-bronze','Bronze','bronze','',0],['b-rosette','Bronze rosettes','bronze','ros',0],['b-engraved','Engraved bronze','bronze eng','ros',0],
  ['b-silver','Beaded silver','silver','',1],['b-silvereng','Engraved silver','silver eng','gui',1],['b-rose','Rose gold and pearl','rose','pearl',1],['b-jade','Carved jade','jade','bi',1],
  ['b-gold','Gold leaf','gold','',1],['b-fleuron','Gold fleurons','gold','fleur',1],['b-laurel','Gold laurel','gold','laurel',1],['b-lapis','Lapis and gold','lapis','lap',1],
  ['b-enamel','Enamel and gold','gold','gem',1],['b-sapphire','Platinum and sapphire','plat','gem',1],['b-holo','Holographic foil','holo','gem',1],
  /* the middle of the ladder, where the ranks now come closer together: the same looks, each with a charge of its own */
  ['b-holostar','Holographic starlight','holo','star',1],['b-obsidian','Obsidian and gold','obsidian','sun',1],['b-obsidlaurel','Obsidian laurel','obsidian','laurel',1],
  ['b-violet','Starlit violet','violet','star',1],['b-violetpearl','Violet and pearl','violet','pearl',1],['b-aurora','Aurora','aurora','crystal',1],['b-auroralap','Aurora and lapis','aurora','lap',1],
  ['b-stars','Constellation','stars','cstar',1],['b-starsfleur','Starlit fleurons','stars','fleur',1],['b-nebula','Nebula','nebula','planet',1],['b-nebulacrystal','Nebula and crystal','nebula','crystal',1],
  ['b-opal','Opal','opal','opal',1],['b-opalsun','Opal sunburst','opal','sun',1],['b-prism','Prismatic crown','prism','prism',2],['b-prismopal','Prismatic opal','prism','opal',2],
  ['b-halo','Haloed obsidian','obsidian','sun',2],['b-halocstar','Haloed constellation','obsidian','cstar',2],['b-tempest','Tempest aurora','aurora','prism',2],['b-tempestopal','Tempest and opal','aurora','opal',2],
  ['b-atlas','Starlit prism','prism','cstar',2],['b-prismsun','Prismatic sun','prism','sun',2],
  ['b-eclipse','Eclipsed nebula','nebula','sun',2],['b-eclipsestar','Eclipse and star','nebula','star',2],['b-opalstar','Opal constellation','opal','cstar',2],['b-opalprism','Opal prism','opal','prism',2],
  ['b-zenith','Holographic crown','holo','prism',2],['b-zenithsun','Holographic noon','holo','sun',2],
  /* the newest top ranks: borders that move */
  ['b-comet','Comet’s tail','comet','cstar',2],['b-cometprism','Comet and prism','comet','prism',2],['b-ember','Living flame','ember','sun',2],['b-tide','Pearl tide','tide','opal',2],['b-sovereign','Sovereign light','sovereign','prism',2],
  /* above them, borders whose light spills over the card's edge */
  ['b-flare','Solar flare','flare','sun',2],['b-corona','Corona','flare','cstar',2],['b-storm','Living storm','storm','crystal',2],['b-tempest2','Thunderhead','storm','prism',2],['b-nova','Supernova','nova','cstar',2],['b-pulsar','Pulsar','nova','opal',2],['b-rift','Prismatic rift','rift','prism',2],['b-shard','Prism shard','rift','crystal',2],['b-apex','Beyond the atlas','apex','prism',2],['b-zenith2','High noon','apex','sun',2],['b-obsid','Obsidian crown','obsid','sun',2],['b-obsidstar','Obsidian night','obsid','cstar',2],['b-eventide','Eventide','lastword','crystal',2],['b-firstlight','First light','lastword','sun',2],['b-lastword','The last word','lastword','prism',2],
  /* past the last word: an afterglow, then a blank page that every colour crosses */
  ['b-postscript','Afterglow','afterglow','cstar',2],['b-blankpage','The blank page','blank','prism',2],
  /* and then the writing: wet ink, gilt-edged pages, a reading-room lamp, marble, an illuminated page, every spine in the library */
  ['b-firstline','Wet ink','ink','star',2],['b-edition','Gilt-edged pages','gilt','fleur',2],['b-required','Reading-room green','lamp','sun',2],
  ['b-canon','Marble and laurel','marble','laurel',2],['b-illum','Illuminated capitals','illum','lap',2],['b-library','Every spine on the shelf','spines','prism',2],
  /* and then the story told: read aloud by candlelight, in every script, between inverted commas, stitched on a sampler,
     spoken in silver, set in type, written in the stars, and in gold leaf, once upon a time */
  ['b-readaloud','Candlelit reading','candle','sun',2],['b-translated','Many scripts','scripts','star',2],['b-quoted','Inverted commas','quote','cstar',2],
  ['b-proverb','Embroidered sampler','sampler','fleur',2],['b-tongue','Speaking silver','argent','laurel',2],['b-alphabet','The type case','type','gem',2],
  ['b-starwrit','Written in starlight','astral','cstar',2],['b-onceupon','Gold-leaf storybook','story','prism',2],
  /* and then the tale retold: by the fire, cut in wood for a fable, woven into a tapestry, at dusk ever after, and from
     page one again in every colour */
  ['b-retold','Fireside tale','hearth','sun',2],['b-moral','Fable woodcut','woodcut','fleur',2],['b-legend','Woven tapestry','tapestry','laurel',2],
  ['b-everafter','Storybook dusk','dusk','cstar',2],['b-pageone','Every page at once','pages','prism',2],
  /* and then the book read again: thumbed, annotated, set to music, kept as a festival, learned by heart, and handed on
     with the pen still wet */
  ['b-secondread','Storybook starlight','story','cstar',2],['b-dogeared','Well-thumbed gilt','gilt','laurel',2],['b-marginalia','Margins in ink','ink','fleur',2],
  ['b-annotated','Footnoted gilt','gilt','gem',2],['b-setmusic','Silver chorus','argent','prism',2],['b-festival','Festival bunting','pages','sun',2],
  ['b-actor','Stage candlelight','candle','prism',2],['b-byheart','Sampler by heart','sampler','laurel',2],['b-anniversary','Anniversary gold','gilt','sun',2],
  ['b-centenary','Centenary marble','marble','sun',2],['b-memory','Dusk and starlight','dusk','star',2],['b-oldcountry','Hearth and laurel','hearth','laurel',2],
  ['b-source','Illuminated source','illum','star',2],['b-began','Woodcut sunrise','woodcut','sun',2],['b-penpassed','Wet ink again','ink','prism',2],
  ['b-openbook','Every page open','pages','crystal',2],
  /* and then what is left when the book is full: a second volume, a surveyor's brass rule, a moon, a postmark, a room of
     oak drawers with a brass handle on each, and the ledger itself (23 December 2026) */
  ['b-volumetwo','Gilt and starlight','gilt','star',2],['b-collected','Spines in laurel','spines','laurel',2],['b-longversion','Type in every colour','type','prism',2],
  ['b-critical','Quoted in laurel','quote','laurel',2],['b-wing','Marble and starlight','marble','cstar',2],['b-footnotes','Fifty thousand stitches','sampler','sun',2],
  ['b-chair','Reading-room laurel','lamp','laurel',2],['b-measure','Surveyor’s brass','brass','gem',2],['b-extramonth','An extra sunset','dusk','sun',2],
  ['b-continent','A map in tapestry','tapestry','star',2],['b-secondmoon','Moonlit silver','moonlit','planet',2],['b-compass','Compass brass','brass','cstar',2],
  ['b-speed','Postmark violet','stampink','star',2],['b-unwritten','Invisible ink','blank','star',2],['b-ovation','Footlights','candle','cstar',2],
  ['b-keys','Keeper’s brass','brass','prism',2],['b-finalstamp','The last of the ink','stampink','sun',2],['b-firstclerk','Filing-room oak','drawers','fleur',2],
  ['b-filed','Every drawer open','drawers','prism',2],['b-ledger','The ledger itself','ledger','prism',2],
  /* and then light: a lamp nobody put out, a mirror, the Earth from the Moon, an hour of noon, a signed aurora, an
     eclipse that waited, a cut stone, a star, a sunrise, and the three copies of a form (1 January 2027) */
  ['b-lightleft','A lamp nobody put out','lantern','sun',2],['b-reflected','Silvered glass','mirror','gem',2],['b-frommoon','The Earth from the Moon','earthrise','planet',2],
  ['b-daylight','An hour of extra noon','daylight','laurel',2],['b-northern','A signed aurora','boreal','crystal',2],['b-eclipsewait','The eclipse that waited','eclipsed','cstar',2],
  ['b-brilliance','Cut and certified','certified','opal',2],['b-namestar','A star of your own','namestar','star',2],['b-sunasks','Sunrise, on request','sunrise','fleur',2],
  ['b-triplicate','White, yellow and pink','triplicate','prism',2]];
/* from here up the border catches the same light as the foil strip */
const ID_BD_LIT=ID_BD.findIndex(b=>b[0]==='b-rose');
const UNLOCKS={
  /* epithets, shown after the nation's name */
  't-lawgiver':{k:'title',n:'the Lawgiver',src:'ach'},'t-builder':{k:'title',n:'the Builder',src:'ach'},'t-explorer':{k:'title',n:'the Explorer',src:'ach'},
  't-cartographer':{k:'title',n:'the Cartographer',src:'ach'},'t-peacemaker':{k:'title',n:'the Peacemaker',src:'ach'},'t-conqueror':{k:'title',n:'the Conqueror',src:'ach'},
  't-unbowed':{k:'title',n:'the Unbowed',src:'ach'},'t-merchant':{k:'title',n:'the Merchant',src:'ach'},'t-champion':{k:'title',n:'the Champion',src:'ach'},'t-initiate':{k:'title',n:'the Initiate',src:'ach'},
  't-spymaster':{k:'title',n:'the Spymaster',src:'ach'},'t-diplomat':{k:'title',n:'the Diplomat',src:'ach'},'t-great':{k:'title',n:'the Great',src:'ach'},
  't-serene':{k:'title',n:'the Serene',src:'ach'},'t-eccentric':{k:'title',n:'the Eccentric',src:'ach'},'t-green':{k:'title',n:'the Green',src:'ach'},
  't-wise':{k:'title',n:'the Wise',src:'ach'},'t-pious':{k:'title',n:'the Pious',src:'ach'},'t-free':{k:'title',n:'the Free',src:'ach'},
  't-curator':{k:'title',n:'the Curator',src:'set'},'t-collector':{k:'title',n:'the Collector',src:'set'},'t-antiquarian':{k:'title',n:'the Antiquarian',src:'set'},
  't-venerable':{k:'title',n:'the Venerable',src:'prestige'},'t-legendary':{k:'title',n:'the Legendary',src:'prestige'},
  't-mythic':{k:'title',n:'the Mythic',src:'prestige'},'t-eternal':{k:'title',n:'the Eternal',src:'prestige'},
  /* earned by finding the riddle of the week among the first ten (Sharp-Eyed) */
  't-sharp':{k:'title',n:'the Sharp-Eyed',src:'ach'},
  /* borders round the nation card, one with each rank */
  ...Object.fromEntries(ID_BD.map(([id,n],i)=>[id,{k:'border',n,src:i?'prestige':'free'}])),
  /* frames round the national flag */
  'f-plain':{k:'frame',n:'Plain',src:'free'},'f-double':{k:'frame',n:'Double rule',src:'free'},'f-parchment':{k:'frame',n:'Parchment',src:'free'},
  'f-gilt':{k:'frame',n:'Gilt',src:'ach'},'f-laurel':{k:'frame',n:'Laurel',src:'ach'},'f-iron':{k:'frame',n:'Riveted iron',src:'ach'},
  'f-rope':{k:'frame',n:'Ship’s rope',src:'set'},'f-ivy':{k:'frame',n:'Ivy',src:'set'},'f-deco':{k:'frame',n:'Art deco',src:'set'},'f-stars':{k:'frame',n:'Ring of stars',src:'prestige'},
  /* patterns behind the national banner */
  'p-guilloche':{k:'pattern',n:'Guilloche',src:'free'},'p-plain':{k:'pattern',n:'Plain',src:'free'},'p-waves':{k:'pattern',n:'Waves',src:'free'},'p-chevron':{k:'pattern',n:'Chevrons',src:'free'},
  'p-stars':{k:'pattern',n:'Starfield',src:'ach'},'p-circuit':{k:'pattern',n:'Circuitry',src:'ach'},'p-compass':{k:'pattern',n:'Compass rose',src:'ach'},
  'p-topo':{k:'pattern',n:'Contour lines',src:'set'},'p-damask':{k:'pattern',n:'Damask',src:'set'},'p-honeycomb':{k:'pattern',n:'Honeycomb',src:'set'},
  /* charges for the coat of arms */
  'c-lion':{k:'charge',n:'Lion',src:'free'},'c-eagle':{k:'charge',n:'Eagle',src:'free'},'c-tower':{k:'charge',n:'Tower',src:'free'},'c-sheaf':{k:'charge',n:'Wheat sheaf',src:'free'},
  'c-star':{k:'charge',n:'Star',src:'free'},'c-sun':{k:'charge',n:'Sun',src:'free'},'c-tree':{k:'charge',n:'Tree',src:'free'},'c-rose':{k:'charge',n:'Rose',src:'free'},
  'c-crown':{k:'charge',n:'Crown',src:'ach'},'c-book':{k:'charge',n:'Open book',src:'ach'},'c-hammer':{k:'charge',n:'Hammer',src:'ach'},'c-key':{k:'charge',n:'Key',src:'ach'},'c-owl':{k:'charge',n:'Owl',src:'ach'},
  'c-ship':{k:'charge',n:'Ship',src:'set'},'c-anchor':{k:'charge',n:'Anchor',src:'set'},'c-fish':{k:'charge',n:'Fish',src:'set'},'c-stag':{k:'charge',n:'Stag',src:'set'},'c-bee':{k:'charge',n:'Bee',src:'set'},'c-moon':{k:'charge',n:'Crescent moon',src:'set'},
  'c-fleur':{k:'charge',n:'Fleur-de-lis',src:'free'},'c-mount':{k:'charge',n:'Trimount',src:'free'},'c-sword':{k:'charge',n:'Sword',src:'ach'},'c-bell':{k:'charge',n:'Bell',src:'ach'},'c-harp':{k:'charge',n:'Harp',src:'ach'},
  /* ten more charges for the arms, the same ten as emblems for the flag; free to everyone */
  'c-acorn':{k:'charge',n:'Acorn',src:'free'},'c-torch':{k:'charge',n:'Torch',src:'free'},'c-scales':{k:'charge',n:'Scales',src:'free'},'c-hourglass':{k:'charge',n:'Hourglass',src:'free'},'c-quill':{k:'charge',n:'Quill',src:'free'},'c-helm':{k:'charge',n:'Ship’s wheel',src:'free'},'c-grapes':{k:'charge',n:'Grapes',src:'free'},'c-lighthouse':{k:'charge',n:'Lighthouse',src:'free'},'c-dove':{k:'charge',n:'Dove',src:'free'},'c-pine':{k:'charge',n:'Pine',src:'free'},'c-horseshoe':{k:'charge',n:'Horseshoe',src:'free'},'c-heart':{k:'charge',n:'Heart',src:'free'},'c-compass':{k:'charge',n:'Compass rose',src:'free'},'c-axe':{k:'charge',n:'Axe',src:'free'},
  /* five more added on 2026-11-14, free as charges and as flag emblems */
  'c-portcullis':{k:'charge',n:'Portcullis',src:'free'},'c-escallop':{k:'charge',n:'Escallop',src:'free'},'c-cornucopia':{k:'charge',n:'Cornucopia',src:'free'},'c-windmill':{k:'charge',n:'Windmill',src:'free'},'c-elephant':{k:'charge',n:'Elephant',src:'free'},
  'e-portcullis':{k:'emblem',n:'Portcullis',src:'free'},'e-escallop':{k:'emblem',n:'Escallop',src:'free'},'e-cornucopia':{k:'emblem',n:'Cornucopia',src:'free'},'e-windmill':{k:'emblem',n:'Windmill',src:'free'},'e-elephant':{k:'emblem',n:'Elephant',src:'free'},
  /* Kasimir Oduya's flag: both come with the answer to “Designed by a Nine-Year-Old” that flies the boy's design (option
     effect ul, kept in n.ppx: see “designs that come with an edict”); edw says which nations the edict reaches */
  'c-motorbike':{k:'charge',n:'Motorbike',src:'edict',ed:'prv-flag-contest',edw:'nations of two provinces or more',tw:'e-motorbike'},
  'c-volcano':{k:'charge',n:'Volcano',src:'edict',ed:'prv-flag-contest',edw:'nations of two provinces or more',tw:'e-volcano'},
  'e-motorbike':{k:'emblem',n:'Motorbike',src:'edict',ed:'prv-flag-contest',edw:'nations of two provinces or more'},
  'e-volcano':{k:'emblem',n:'Volcano',src:'edict',ed:'prv-flag-contest',edw:'nations of two provinces or more'},
  /* five more designs that come with one answer to an edict (option effect ul), each drawn where its kind is:
     Past Green (CZ_TINCT pgreen, czPgDef; accent pgreen), Camouflage (FG_PAT camo), the cat vignette (CU_POR cat,
     CU_LOCK.por), the carved lintel (.mf-lintel) and the robot vacuum over the capital (VAC_PIN) */
  'tn-pgreen':{k:'tinct',n:'Past Green',src:'edict',ed:'odd-new-colour'},'a-pgreen':{k:'accent',n:'Past Green',src:'edict',ed:'odd-new-colour'},
  'fp-camo':{k:'fpat',n:'Camouflage',src:'edict',ed:'flag-camo'},'cv-cat':{k:'cupor',n:'Cat',src:'edict',ed:'counterfeit'},
  'm-lintel':{k:'motto',n:'Carved lintel',src:'edict',ed:'motto-step'},'pn-vacuum':{k:'pin',n:'Robot vacuum',src:'edict',ed:'rob-vacuum'},
  'e-acorn':{k:'emblem',n:'Acorn',src:'free'},'e-torch':{k:'emblem',n:'Torch',src:'free'},'e-scales':{k:'emblem',n:'Scales',src:'free'},'e-hourglass':{k:'emblem',n:'Hourglass',src:'free'},'e-quill':{k:'emblem',n:'Quill',src:'free'},'e-helm':{k:'emblem',n:'Ship’s wheel',src:'free'},'e-grapes':{k:'emblem',n:'Grapes',src:'free'},'e-lighthouse':{k:'emblem',n:'Lighthouse',src:'free'},'e-dove':{k:'emblem',n:'Dove',src:'free'},'e-pine':{k:'emblem',n:'Pine',src:'free'},
  /* five icons earned with an easy first-steps achievement: one achievement gives the charge and, through tw, the
     same icon as a flag emblem (see the achievements' unlock source) */
  'c-spyglass':{k:'charge',n:'Spyglass',src:'ach',tw:'e-spyglass'},'c-letter':{k:'charge',n:'Sealed letter',src:'ach',tw:'e-letter'},'c-candle':{k:'charge',n:'Candle',src:'ach',tw:'e-candle'},'c-spade':{k:'charge',n:'Spade',src:'ach',tw:'e-spade'},'c-mace':{k:'charge',n:'Mace',src:'ach',tw:'e-mace'},
  'e-spyglass':{k:'emblem',n:'Spyglass',src:'ach'},'e-letter':{k:'emblem',n:'Sealed letter',src:'ach'},'e-candle':{k:'emblem',n:'Candle',src:'ach'},'e-spade':{k:'emblem',n:'Spade',src:'ach'},'e-mace':{k:'emblem',n:'Mace',src:'ach'},
  /* four tinctures for the arms, each earned with an achievement (CZ_TN_U) */
  'tn-lime':{k:'tinct',n:'Lime',src:'ach'},'tn-turq':{k:'tinct',n:'Turquoise',src:'ach'},'tn-nuit':{k:'tinct',n:'Night blue',src:'ach'},'tn-gilt':{k:'tinct',n:'Shining gold',src:'ach'},
  /* extra emblems for the flag designer */
  'e-crown':{k:'emblem',n:'Crown',src:'ach'},'e-eagle':{k:'emblem',n:'Eagle',src:'ach'},'e-gear':{k:'emblem',n:'Gear',src:'ach'},
  'e-anchor':{k:'emblem',n:'Anchor',src:'set'},'e-tree':{k:'emblem',n:'Tree',src:'set'},'e-wave':{k:'emblem',n:'Wave',src:'set'},
  /* accent colours for your own screen */
  'a-teal':{k:'accent',n:'Teal',src:'free'},'a-crimson':{k:'accent',n:'Crimson',src:'free'},'a-cobalt':{k:'accent',n:'Cobalt',src:'free'},'a-forest':{k:'accent',n:'Forest',src:'free'},'a-slate':{k:'accent',n:'Slate',src:'free'},
  'a-amber':{k:'accent',n:'Amber',src:'ach'},'a-violet':{k:'accent',n:'Violet',src:'ach'},'a-rose':{k:'accent',n:'Rose',src:'set'},'a-gold':{k:'accent',n:'Gold',src:'prestige'},
  /* the stamp on enacted decisions */
  's-senate':{k:'stamp',n:'Seal of state',src:'free'},'s-enacted':{k:'stamp',n:'Enacted',src:'free'},'s-gold':{k:'stamp',n:'Gold seal',src:'ach'},'s-royal':{k:'stamp',n:'Royal assent',src:'ach'},'s-wax':{k:'stamp',n:'Wax seal',src:'set'},
  's-indigo':{k:'stamp',n:'Enacted, in indigo',src:'streak'},
  /* a frame round the motto on the nation page, and the capital's marker on the world map */
  'm-cartouche':{k:'motto',n:'Cartouche',src:'streak'},'pn-pennant':{k:'pin',n:'Pennant',src:'streak'},
  /* keepsakes from the letters from Willow Street, one for each letter answered (see that section) */
  't-welllit':{k:'title',n:'the Well-Lit',src:'ws'},'s-received':{k:'stamp',n:'Received, with thanks',src:'ws'},'e-loaf':{k:'emblem',n:'Loaf',src:'ws'},'a-crust':{k:'accent',n:'Crust',src:'ws'},
  'm-quote':{k:'motto',n:'Quotation marks',src:'ws'},'p-cobble':{k:'pattern',n:'Cobblestones',src:'ws'},'f-crayon':{k:'frame',n:'Crayon',src:'ws'},'pn-lamp':{k:'pin',n:'Street lamp',src:'ws'},
  /* and from Act II, letters 9 to 16 */
  'e-nib':{k:'emblem',n:'Pen nib',src:'ws'},'p-lamprow':{k:'pattern',n:'Lamplit streets',src:'ws'},'a-rye':{k:'accent',n:'Rye',src:'ws'},'s-border':{k:'stamp',n:'Passed at the border',src:'ws'},
  'm-ribbon':{k:'motto',n:'Ribbon banner',src:'ws'},'f-willow':{k:'frame',n:'Willow',src:'ws'},'t-answering':{k:'title',n:'the Answering',src:'ws'},'pn-willow':{k:'pin',n:'Willow tree',src:'ws'},
  /* and from Act III, letters 17 to 24 */
  's-delivered':{k:'stamp',n:'Delivered, late',src:'ws'},'e-envelope':{k:'emblem',n:'Envelope',src:'ws'},'a-blueink':{k:'accent',n:'Blue-black ink',src:'ws'},'p-franking':{k:'pattern',n:'Franking marks',src:'ws'},
  'm-postmark':{k:'motto',n:'Postmark',src:'ws'},'f-airmail':{k:'frame',n:'Airmail',src:'ws'},'t-unforgotten':{k:'title',n:'the Unforgotten',src:'ws'},'pn-pillarbox':{k:'pin',n:'Pillar box',src:'ws'},
  /* and for a twin street (letter 22, or an offer accepted) */
  's-twinned':{k:'stamp',n:'Twinned streets',src:'ws'},
  /* the World City achievements (11 December 2026): five World Cities, ten, and fifty (the skyline, an epithet and an accent) */
  't-cosmo':{k:'title',n:'the Cosmopolitan',src:'ach'},'a-platinum':{k:'accent',n:'Platinum',src:'ach'},
  'c-skyline':{k:'charge',n:'Skyline',src:'ach',tw:'e-skyline'},'e-skyline':{k:'emblem',n:'Skyline',src:'ach'},'t-spires':{k:'title',n:'the Thousand-Spired',src:'ach'},'a-citylights':{k:'accent',n:'City Lights',src:'ach'}
};
const UNLOCK_SOURCES=[];
function unlocksOf(n){
  const out=new Set(Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].src==='free'));if(!n)return out;
  for(const s of UNLOCK_SOURCES){try{for(const id of s.earned(n)||[])if(UNLOCKS[id])out.add(id);}catch(e){}}
  return out;
}
function unlockHow(id){
  const u=UNLOCKS[id];if(!u)return '';if(u.src==='free')return 'Free to use.';
  for(const s of UNLOCK_SOURCES){try{const h=s.how(id);if(h)return h;}catch(e){}}
  return u.src==='ach'?'Earned with an achievement.':u.src==='set'?'Earned by completing a collection.':'Earned with achievement points.';
}

/* ───────── Round 4 (B): the collection and the Museum of Progress ───────── */
/* 184 artefacts in 17 sets. Each is earned by something the nation has done (its tally), holds (its
   laws, land, cabinet) or has reached (its census highs and lows). Chance finds draw from the nation's
   seed and a count, so saving more often never changes what turns up. Owned artefacts live in n.coll
   ({id: time}), completed sets in n.colS ({set: time}), pins in n.colPin, the museum's name in n.colNm. */
const COL_RAR={c:['Common',1],u:['Uncommon',2],r:['Rare',3],l:['Legendary',4]};
const colT=(k,v)=>({f:n=>tallyOf(n,k)>=v,p:n=>[tallyOf(n,k),v]});
const colAny=(...ks)=>({f:n=>ks.some(k=>tallyOf(n,k)>0)});
const colTD=(pre,v)=>({f:(n,X)=>colPre(n,X,pre)>=v,p:(n,X)=>[colPre(n,X,pre),v]});
const colPol=k=>({f:n=>!!(n.policies&&n.policies[k])});
const colHi=(k,v)=>({f:n=>colRange(n,k).max>=v,p:n=>[Math.floor(colRange(n,k).max),v]});
const colLo=(k,v)=>({f:n=>colRange(n,k).min<=v});
const colGeo=(j,v)=>({f:n=>colGeoB(n,j)>=v,p:n=>[colGeoB(n,j),v]});
const colDraw=(key,tk,p,cap)=>({f:n=>tallyOf(n,tk)>=colHit(n,key,p,cap),ch:1});
const colF=f=>({f});
const colB=k=>colT('build:'+k,1);
const colMile=i=>colT('mile:'+i,1);
const colMed=ev=>({f:n=>['g','s','b'].some(c=>tallyOf(n,'medal:'+ev+':'+c)>0)});
/* the same for an event added later: nw, when it was added (edStart(GAMES_V3), Mon 14 Dec 2026), so a set finished
   before then stays finished (colSetDone) */
const colMedNew=ev=>({...colMed(ev),nw:Date.UTC(2026,11,14)});
const colCoin=id=>colAny('trade:'+id,'dm:'+id,'deal:'+id);
const colSite=k=>colT('site:'+k,1);
const colAge=d=>({f:(n,X)=>!!n.founded&&X.now-n.founded>=d*DAY,p:(n,X)=>[Math.max(0,Math.floor((X.now-(n.founded||X.now))/YEAR_MS)),Math.round(d/2)]});
const colTitled=(n,keys)=>keys.includes(n.pretitle);
/* [id, name, glyph, colour, rarity, museum label, hint, rule] */
const COL_SETS=[
 {id:'stamps',n:'Stamps of the Realm',d:'Every decision of state is commemorated on a stamp, whether the public wanted one or not.',u:['a-rose'],fx:{culture:1},items:[
  ['st-econ','The Penny Ledger','stamp','#B3302A','c','A brick-red definitive showing a ledger balanced on a coin. Collectors prize the printing where the sums add up.','Make five decisions about the economy and work.',colT('iss:econ',5)],
  ['st-society','The Family Portrait','stamp','#C27C2C','c','Three generations arranged by height on a single stamp. The grandmother was cropped from later printings at her own request.','Make five decisions about society and the family.',colT('iss:society',5)],
  ['st-rights','The Habeas Corpus Halfpenny','stamp','#3A7CA5','c','A pale blue stamp bearing the scales of justice. The scales are slightly uneven, which the Post Office insists is artistic.','Make five decisions about rights and justice.',colT('iss:rights',5)],
  ['st-gov','The Ballot Box Commemorative','stamp','#5A2D82','c','Issued to celebrate good government. The design committee voted on it eleven times and then went to lunch.','Make five decisions about government and politics.',colT('iss:gov',5)],
  ['st-welfare','The Health Visitor','stamp','#2E8B6A','c','A green stamp showing a nurse, a thermometer and a queue. Licking it is discouraged on hygiene grounds.','Make five decisions about health and education.',colT('iss:welfare',5)],
  ['st-nature','The Hedgerow Series','stamp','#5C8A2E','c','Six birds on six stamps, all in one hedge. A seventh was never printed because it would not sit still.','Make five decisions about the environment and farming.',colT('iss:nature',5)],
  ['st-tech','The Thinking Engine Airmail','stamp','#2F5DA8','u','An airmail stamp of a calculating machine in flight. Neither airmail nor calculating machines were expected to last.','The Ministry of Science issues stamps too. Decide on its business now and then.',colT('iss:tech',3)],
  ['st-culture','The Brass Band Special','stamp','#C9961A','c','A gold stamp of a tuba, issued for the national festival. It is said to be audible from across the sorting office.','Make five decisions about culture, sport and leisure.',colT('iss:culture',5)],
  ['st-world','The Gunboat Overprint','stamp','#46606E','c','An old harbour stamp overprinted with a gunboat in a hurry. Diplomats prefer the original.','Make five decisions about defence and foreign affairs.',colT('iss:world',5)],
  ['st-weird','The Inverted {A}','stamp','#B4539B','u','A printing error showed the national {A} upside down. The {A} did not seem to mind, so neither did the Post Office.','Some decisions are stranger than others. Take a few of those.',colT('iss:weird',3)],
  ['st-black','The Penny Black of the Reach','stamp','#2B2B2B','r','A sheet of one hundred stamps, each for a decision nobody can now undo. Philatelists handle it with tongs and reverence.','Awarded to a government with a great many decisions behind it.',colT('iss',100)],
  ['st-misprint','The Misprint','stamp','#D1495B','l','A stamp printed with the wrong nation’s name, in the wrong colour, at the wrong value. Collectors would trade a coastline for it.','Somewhere in the paperwork of government, a printer will slip.',colDraw('misprint','iss',1/150,400)]]},
 {id:'wild',n:'Relics of the Wild',d:'What your explorers carried home from the far edges of the map, labelled in their own handwriting.',u:['c-stag'],fx:{tour:1},items:[
  ['wi-falls','A Phial of Falls Water','bottle','#3A8FD1','u','Collected at the foot of a waterfall taller than a cathedral. It has been sitting very still ever since.','Find a great waterfall on an expedition.',colSite('falls')],
  ['wi-peak','The Summit Pennant','flag','#D1495B','r','Planted on an unclimbed peak and carried down again to prove it. The mountain has not been told.','Something left at the very top of the world.',colSite('peak')],
  ['wi-grove','A Cutting from the Ancient Grove','specimen','#3E9B5C','u','Taken, with permission, from a tree older than any kingdom. The tree has not yet replied.','Find a grove of very old trees.',colSite('grove')],
  ['wi-meteor','A Fragment of the Meteorite','rock','#6F6A75','c','A piece of the sky that landed in a field. The farmer would like the field back.','Send explorers to a meteorite crater.',colSite('meteor')],
  ['wi-springs','A Ticket to the Hot Springs','ticket','#E07A2F','u','Admits one, plus towel. The springs had no ticket office until your explorers built one.','Find hot springs on an expedition.',colSite('springs')],
  ['wi-valley','A Sheaf from the Hidden Valley','wheat','#D9A42B','u','Wheat grown in a valley nobody knew was there. It tastes faintly of being undiscovered.','Find a hidden valley in the hills or mountains.',colSite('valley')],
  ['wi-seep','A Jar of Seep Oil','jar','#3B3530','u','Black, sticky and quietly valuable. Labelled ‘do not drink’ after an incident nobody will discuss.','Find oil seeping from the ground.',colSite('seep')],
  ['wi-colony','A Feather from the Lost Colony','feather','#6F8A99','r','Shed by a member of a lost colony of {As}, who seemed pleased to be found and less pleased to be counted.','Something living, left alone on a faraway rock.',colSite('colony')],
  ['wi-boot','The Explorer’s Left Boot','boot','#8A5A33','c','All that came back from an expedition that went the wrong way with great confidence. The right boot is still out there.','Lose an expedition in the wilds.',colT('exp:lost',1)]]},
 {id:'ancient',n:'Relics of the Ancients',d:'Objects made by hands older than the nation’s, and catalogued by hands that should have worn gloves.',u:['f-ivy'],fx:{culture:1},items:[
  ['an-ruins','A Lintel from the Lost City','tablet','#A68A64','u','It once held up a doorway in a city nobody remembers. Now it holds up a label.','Explore the ruins of a lost city.',colSite('ruins')],
  ['an-idol','The Idol’s Nose','statuette','#5E7D4C','r','Removed from a great stone idol in a bog, for study. The idol has been sniffing pointedly ever since.','Something sunk in a bog, best left there.',colSite('idol')],
  ['an-cave','A Rubbing from the Painted Cave','scroll','#B5653A','u','Charcoal on paper, taken from walls painted before writing. The animals in it are clearly arguing.','Find a cave with painted walls.',colSite('cave')],
  ['an-stones','A Chip of Standing Stone','tablet','#7D8288','c','Struck from a ring of standing stones by a junior explorer, who has been apologising to it since.','Send explorers to a ring of standing stones.',colSite('stones')],
  ['an-monastery','The Monastery Bell','bell','#B8862B','r','Given by monks who still live in the cliff, in exchange for news. They were not impressed by the news.','Climb to where the monks keep their silence.',colSite('monastery')],
  ['an-wreck','A Doubloon from the Treasure Wreck','coin','#D4A52A','r','Salvaged from a treasure ship on a remote islet. Its value is purely historical, says the Treasury, after trying to spend it.','Treasure lies where few ships go.',colSite('wreck')],
  ['an-first','The Pathfinder’s Compass','compass','#1D6A5C','u','It points north, mostly, and otherwise to wherever nobody has been yet. It once led your explorers somewhere first.','Be the first nation to discover a site.',colT('first',1)],
  ['an-great','The Society’s Gold Medal','medal','#C9A227','r','Awarded by the Society of Explorers for a remarkable discovery. The ribbon is slightly singed, for reasons the Society declines to give.','The Society of Explorers rewards only the remarkable.',colT('exp:great',1)],
  ['an-fools','A Lump of Fool’s Gold','crystal','#C8A93E','u','Brought home in triumph from an expedition that found only traces. It is pyrite, and it is the pride of the collection.','Expeditions that find only traces sometimes bring back something shiny.',colDraw('fools','exp:traces',1/3,6)]]},
 {id:'medals',n:'The Medal Cabinet',d:'Every medal your athletes, cooks, singers and chess players brought home from the Meridian Games, polished weekly by a man who was never picked.',u:['f-deco'],fx:{happy:1},items:[
  ['me-national','The National Sport Medal','medal','#C9A227','c','Won in the host’s national sport, which your team learnt on the boat over.','Win a medal in the host’s national sport at the Games.',colMed('national')],
  ['me-athletics','The Athletics Medal','medal','#B0B7BD','c','Won on the track, in shoes the Treasury considers an extravagance.','Win a medal in athletics at the Games.',colMed('athletics')],
  ['me-olympiad','The Olympiad Medal','medal','#3A8FD1','u','Awarded for a proof that took four hours, and a calculator that took the weekend.','Win a medal at the Science Olympiad.',colMed('olympiad')],
  ['me-cookery','The Golden Ladle','spoon','#D9A42B','u','From the Grand Cookery Contest. The judges ate all three medal-winning entries before deciding.','Win a medal at the Grand Cookery Contest.',colMed('cookery')],
  ['me-song','The Crystal Microphone','crystal','#7B5BC4','u','From the Song Contest. The winning song had one word, sung with feeling for four minutes.','Win a medal at the Song Contest.',colMed('song')],
  ['me-chess','The Silver Rook','rook','#9AA3AA','u','From the Chess Championship, after a game so long that both players aged visibly.','Win a medal at the Chess Championship.',colMed('chess')],
  ['me-regatta','The Oar of Honour','flag','#2A9D8F','u','From the Regatta, carved with the names of a crew that rowed in nearly the same direction.','Win a medal at the Regatta.',colMed('regatta')],
  ['me-strongman','The Iron Kettlebell','kettlebell','#5A5F66','u','Your strongman carried it home under one arm and the trophy cabinet under the other.','Win a medal at the Strongman.',colMed('strongman')],
  ['me-architecture','The Plumb Line','dividers','#9C6B3F','u','From the Architecture Prize. It hangs perfectly straight, which is more than can be said for the winning tower.','Win a medal at the Architecture Prize.',colMed('architecture')],
  ['me-debate','The Gavel of Reason','gavel','#7A4A2A','u','From the Great Debate, which your team won by agreeing with everyone in turn.','Win a medal at the Great Debate.',colMed('debate')],
  ['me-tattoo','The Bugle of the Tattoo','bugle','#C9961A','u','From the Military Tattoo. It plays one note, very loudly, at dawn.','Win a medal at the Military Tattoo.',colMed('tattoo')],
  ['me-marathon','The Running Shoe','boot','#E07A2E','u','From the Marathon. Worn for forty-two kilometres and never washed since, by order of the Ministry of Culture and Sport.','Win a medal in the Marathon.',colMedNew('marathon')],
  ['me-flowers','The Silver Trowel','spade','#8FA3A8','u','From the Flower Show. The winning rose was measured, photographed and briefly sniffed by a minister.','Win a medal at the Flower Show.',colMedNew('flowers')],
  ['me-fire','The Fire Bell','bell','#C0392B','u','From the Fire Brigade Games. It is rung only for real fires and on the anniversary of the win.','Win a medal at the Fire Brigade Games.',colMedNew('fire')],
  ['me-tug','The Anchor’s Medal','anchor','#6B7B8C','u','From the Tug of War, for the last puller on the rope, who is called the anchor and did not move all afternoon.','Win a medal in the Tug of War.',colMedNew('tug')],
  ['me-choir','The Golden Hymn Sheet','music','#D4AF37','u','From the Choir Festival. The altos were magnificent. The tenors have asked not to be mentioned.','Win a medal at the Choir Festival.',colMedNew('choir')],
  ['me-inventors','The Cog of Genius','gear','#7F8C8D','u','From the Inventors’ Fair, where your machine peeled an apple in only eleven steps.','Win a medal at the Inventors’ Fair.',colMedNew('inventors')],
  ['me-paperwork','The Seal of Prompt Approval','seal','#A93226','u','From the Paperwork Pentathlon: a tax return, a planning form, a parking appeal, a passport renewal and a dog licence, all in triplicate before lunch.','Win a medal at the Paperwork Pentathlon.',colMedNew('paperwork')],
  ['me-gold','The Golden Haul','medallion','#D4A52A','l','Ten gold medals, melted into one larger gold medal by a jeweller who misunderstood the brief.','A great weight of gold, won over many Games.',colT('medal:g',10)]]},
 {id:'treaty',n:'The Treaty Room',d:'War and peace in the order they happened, signed in triplicate and filed by a clerk who has seen everything twice.',u:['c-anchor'],fx:{safety:1},items:[
  ['tr-war','The Declaration of War','scroll','#B3302A','c','Signed in a hurry and read aloud slowly. The tea ring on the original is believed to be nerves.','Declare war on another nation.',colT('log:war',1)],
  ['tr-ultimatum','The Unwelcome Ultimatum','letter','#3B3530','u','Delivered by a computer nation’s envoy, who stayed for lunch. The war it declared lasted longer than the lunch.','Give a hawkish neighbour a reason to quarrel.',colT('log:npcwar',1)],
  ['tr-standard','A Captured Standard','flag','#8E1B2F','u','Taken from a hex your army seized. Its former owners have written twice to ask for it back.','Seize a hex in war.',colT('conq',1)],
  ['tr-front','The Map of the Front','map','#8E1B2F','r','Pins, string and a dozen hexes that changed hands. Nobody has dared to take the pins out.','Hold the front for a long campaign.',colT('conq',12)],
  ['tr-lament','The Lost Province Lament','music','#46606E','c','A song written when a hex was taken from you. It has eleven verses and no chorus, because nobody could bear to repeat it.','Lose a hex in war.',colT('lostc',1)],
  ['tr-peace','The Peace Treaty','scroll','#2E8B6A','u','Both signatures are in the same ink, borrowed from the same pen, which is also in the collection.','Make peace after a war.',colT('log:peace',1)],
  ['tr-white','The White Flag','flag','#E9E4D8','r','Waved when your nation handed back the land it had taken. It is very clean, having been used exactly once.','A peace that gives something back.',colF(n=>(n.log||[]).some(l=>l.k==='peace'&&l.fx==='return'))],
  ['tr-charter','The Alliance Charter','scroll','#1C4D9E','u','The founding articles of an alliance, signed by members who each read a different draft.','Found or join an alliance.',colAny('log:alfound','log:aljoin')],
  ['tr-cede','The Ceded Boundary Stone','tablet','#8A8F80','u','A boundary marker dug up and carried a few yards to the left, to the delight of the neighbours.','Give a border hex to a neighbour.',colT('log:cede',1)],
  ['tr-annex','The Deed of Annexation','seal','#6A3DB3','r','Witnessed by the Meridian Court of Arbitration, which wrote ‘hmm’ in the margin.','Some borders are redrawn at a desk.',colT('log:take',1)],
  ['tr-olive','The Olive Branch','specimen','#6B8E3A','r','Pressed between the pages of three peace treaties. It is now very flat and very wise.','Peace, made more than once, with more than one nation.',colTD('peace:',3)],
  ['tr-pact','The Mutual Defence Pin','badge','#1C4D9E','c','Worn by ministers to show the nation is in a defence alliance. Also useful for holding up trousers in a crisis.','Enact a defence alliance by law.',colPol('defencePact')]]},
 {id:'carto',n:'The Cartographer’s Drawers',d:'Shallow drawers of maps, deeds and measuring tools, each from a day when the nation got larger, wetter or more argumentative about its borders.',u:['f-rope'],fx:{edu:1},items:[
  ['ca-chain','The Surveyor’s Chain','chain','#9AA3AA','c','Sixty-six feet of linked iron, used to measure the first land claimed on the map. It measured it twice, to be sure.','Spend a land credit on the map.',colT('claim',1)],
  ['ca-theodolite','The Theodolite','tripod','#B8862B','u','For measuring angles, distances and the patience of farmers whose fields are being measured.','Claim plenty of land on the map.',colT('claim',25)],
  ['ca-atlas','The Great Atlas','book','#1D6A5C','r','Too large to open without two attendants. Every page is a hex the nation chose for itself.','A nation that keeps on spreading.',colT('claim',120)],
  ['ca-spade','The Dyke Builder’s Spade','spade','#8A5A33','u','Used to reclaim the first hex of land from the sea. The sea has filed a complaint.','Reclaim land from the sea by decision.',colT('rec',1)],
  ['ca-polder','The Polder Plan','map','#8DB33A','r','A plan of new land below sea level, with arrows pointing hopefully at the pumps.','Win a good deal of land back from the sea.',colT('rec',6)],
  ['ca-charter','The City Charter','scroll','#C27C2C','c','Granted to your second city, which immediately asked for a bigger charter.','Found a second city.',colT('cities',2)],
  ['ca-planner','The Town Planner’s Compasses','dividers','#B8862B','u','Used to draw four cities in perfect circles. None of the cities turned out to be circular.','Found several cities.',colT('cities',4)],
  ['ca-ring','The Ring of Eight','ring','#D4A52A','l','A ring set with eight stones, one for each city the nation holds. The jeweller ran out of finger.','A nation of the full count of cities.',colF(n=>(n.cities||[]).length>=8)],
  ['ca-sign','The Renamed Signpost','sign','#9C6B3F','u','Still bearing the old name, crossed out, and the new one spelt two different ways.','Rename a city.',colT('log:cityren',1)],
  ['ca-key','The Key to the Abandoned City','key','#7D6B4F','r','Handed over when a city was abandoned. It opens nothing now, but the locksmith says it is a very good key.','Some cities are given up.',colT('log:cityab',1)],
  ['ca-coast','The Coastal Chart','map','#3A8FD1','u','Every bay, spit and inlet of the national coastline, with the sea monsters left in for tradition.','Hold a long coastline.',colF(n=>!!(n.geo&&n.geo.co>=20))],
  ['ca-auto','The Land Office Rubber Stamp','seal','#2A9D8F','c','Approves land claims automatically, as instructed. It has never once asked where.','Let the land office spend credits for you.',colT('log:autoland',1)]]},
 {id:'coins',n:'Coins of the Reach',d:'A coin from every treasury your nation has traded with or written to, displayed heads up, as the treasuries requested.',u:['c-ship'],fx:{wealth:1},items:[
  ['co-own','The First {C}','coin','#C9A227','c','The first {C} ever struck in {N}, bearing a profile of the {L} that nobody thought flattering.','Found a nation.',colF(n=>!!n.founded)],
  ['co-vellmark','The Vellmark Mark','coin','#8E1B2F','c','Stamped with a boar and the words ‘Order Above All’. It is precisely the regulation weight.','Trade with Vellmark, or write to it.',colCoin('npc-vellmark')],
  ['co-oskaloo','The Oskaloo Bean','bean','#8DB33A','c','The currency of Oskaloo is an actual bean. This one has been varnished, to stop it becoming a plant.','Trade with Oskaloo, or write to it.',colCoin('npc-oskaloo')],
  ['co-brennoch','The Brennoch Tithe','coin','#E9E4D8','c','A coin of Saint Brennoch, blessed on both sides. Spending it is permitted, but frowned upon.','Trade with Saint Brennoch, or write to it.',colCoin('npc-brennoch')],
  ['co-karvesk','The Karvesk Ruble','coin','#B3302A','c','Minted in Steelgrad to the Plan’s exact specifications. The Plan specified it would be worth more.','Trade with Karvesk, or write to it.',colCoin('npc-karvesk')],
  ['co-lucanto','The Lucanto Lira','coin','#2A9D8F','c','Perfectly balanced, like everything in Lucanto. It lands on its edge more often than is natural.','Trade with Lucanto, or write to it.',colCoin('npc-lucanto')],
  ['co-tarrow','The New Tarrow Dollar','coin','#3E9B5C','c','Sponsored on the reverse by a bank. The bank is also on the obverse, and around the edge.','Trade with New Tarrow, or write to it.',colCoin('npc-tarrow')],
  ['co-marrowmere','The Marrowmere Shilling','coin','#9C6B3F','c','Struck with the King’s head and the reminder ‘Father Knows Best’. It is accepted wherever the King says so.','Trade with Marrowmere, or write to it.',colCoin('npc-marrowmere')],
  ['co-ilsund','The Ilsund Krona','coin','#3A8FD1','c','Holed in the middle, so Ilsund’s fishermen can keep their savings on the net.','Trade with the Ilsund Isles, or write to them.',colCoin('npc-ilsund')],
  ['co-hoard','The Merchant’s Hoard','purse','#8A5A33','r','Coins of five nations kept in one purse. They clink in five different accents.','Trade widely, and with many.',colTD('trade:',5)],
  ['co-ingot','The Sovereign Wealth Ingot','ingot','#D4A52A','u','Cast for the sovereign wealth fund and kept in a vault so secure that the fund manager has never seen it.','Put the nation’s riches away in a fund.',colPol('oilFund')]]},
 {id:'letters',n:'Letters from Abroad',d:'The nation’s correspondence, opened, read and occasionally answered.',u:['s-wax'],fx:{pol:1},items:[
  ['le-first','The First Letter','letter','#C27C2C','c','Your nation’s first letter abroad, kept as a draft. The version actually sent was shorter and much more polite.','Send a letter to another nation.',colT('dm',1)],
  ['le-reply','A Reply from Abroad','letter','#1C4D9E','c','The first letter another nation sent back, on heavy paper with a crest you have to squint at.','Write to a computer nation and wait for its answer.',colF((n,X)=>(n.dm||[]).some(m=>m.i&&m.t<=X.now))],
  ['le-bundle','A Bundle Tied with String','bundle','#B5A27A','u','Twenty letters, tied together by a clerk who could not face filing them.','Keep up a lively correspondence.',colT('dm',20)],
  ['le-pouch','The Diplomatic Pouch','purse','#5A2D82','u','Sealed, stamped and immune from inspection. Customs officers stare at it wistfully.','Write to several different nations.',colTD('dm:',4)],
  ['le-bottle','A Message in a Bottle','bottle','#2A9D8F','r','Washed up on your coast, addressed to nobody in particular. It says ‘wish you were here’, which is unsettling.','The sea sometimes answers those who write often.',colDraw('bottle','dm',1/12,40)],
  ['le-fence','A Note over the Fence','card','#8DB33A','c','A neighbour’s complaint about something your nation did, written on the back of their complaint about something else.','Make five decisions that involve your neighbours.',colT('iss:nb',5)],
  ['le-file','The Follow-Up File','book','#46606E','u','Where unfinished stories go to become finished stories. The file is thicker than the story.','See a story through to its sequel.',colT('iss:chain',3)],
  ['le-due','The Postage Due Notice','ticket','#D1495B','c','Stamped on every edict sent back unanswered. The fee is waived, but the look is not.','Veto three edicts.',colT('dismiss',3)],
  ['le-carbon','The Carbon Copy','card','#3A8FD1','c','A faint blue copy of your first trade offer, made so the original could go off and be accepted.','Propose a trade deal.',colT('deal',1)]]},
 {id:'spies',n:'Spy Gadgets',d:'Equipment of the intelligence service, declassified once it stopped working, or once it worked a little too well.',u:['c-moon'],fx:{safety:1},items:[
  ['sp-moustache','The False Moustache','moustache','#3B3530','c','Issued to every new agent. The adhesive is strong enough for one mission and one sneeze.','Send a spy abroad.',colT('spy',1)],
  ['sp-case','The Empty Briefcase','case','#5A3E2B','c','Brought back from a mission that found nothing of interest. It is still, technically, classified.','Send a spy who finds nothing at all.',colT('spy:nothing',1)],
  ['sp-coin','The Hollow Coin','coin','#9AA3AA','c','It held a microdot of a foreign army’s dossier. Several agents have since spent it by mistake.','Bring home a military dossier.',colT('spy:dossier',1)],
  ['sp-periscope','The Folding Periscope','periscope','#46606E','c','Used to survey a border from behind a hedge. It folds into a walking stick that cannot be walked on.','Have a spy survey an enemy border.',colT('spy:survey',1)],
  ['sp-camera','The Microfilm Camera','camera','#2B2B2B','u','Small enough for a cufflink and loud enough to be heard next door. It photographed one set of blueprints, upside down.','Steal something useful.',colT('spy:theft',1)],
  ['sp-pen','The Exploding Fountain Pen','pen','#8E1B2F','u','Writes beautifully until the third full stop. The Ministry still uses it to sign budgets.','Have a spy cause some trouble.',colT('spy:sabotage',1)],
  ['sp-warrant','The Arrest Warrant','card','#B3302A','u','Issued by a foreign police force for one of your agents, who is described in it very unkindly.','Not every agent comes home.',colT('spy:caught',1)],
  ['sp-radio','The Cufflink Radio','radio','#6A3DB3','r','The receiving end of an informant inside a foreign high command. It mostly picks up the canteen menu.','Someone high up, on the other side, who talks.',colT('spy:informant',1)],
  ['sp-cipher','The Masterstroke Cipher Wheel','gear','#D4A52A','l','Used once, perfectly. Nobody now remembers the key, which the service regards as proof of success.','One perfect night’s work.',colT('spy:master',1)],
  ['sp-lanyard','The Bureau Lanyard','badge','#2B2B2B','u','Worn by staff of the national intelligence bureau. It says ‘Visitor’ on it, for cover.','Set up an intelligence service by law.',colF(n=>!!(n.policies&&(n.policies.counterIntel||n.policies.spyAgency)))]]},
 {id:'village',n:'The Model Village',d:'Scale models of the nation’s great works, built by apprentices and dusted by volunteers.',u:['p-honeycomb'],fx:{tour:1},items:[
  ['mv-market','The Market Hall in Miniature','model','#C27C2C','c','Complete with tiny stalls and a tiny man shouting about tiny melons.','Build a Market Hall.',colB('market')],
  ['mv-theatre','The Model Theatre','mask','#8E1B2F','c','The curtain really rises. The cast is a single painted mouse, held over from an earlier exhibit.','Build a Theatre.',colB('theatre')],
  ['mv-harbour','The Harbour Diorama','anchor','#2A9D8F','u','A model harbour with real water, which the attendants change on Tuesdays.','Build a Harbour in a coastal city.',colB('harbour')],
  ['mv-fortress','The Fortress in Plaster','tower','#7D8288','u','Built to scale, and to the same exacting standards of paranoia.','Build a Fortress.',colB('fortress')],
  ['mv-barracks','The Toy Barracks','soldier','#B3302A','c','Forty lead soldiers on permanent parade. Two have deserted under the glass.','Build Barracks.',colB('barracks')],
  ['mv-housing','The Model Estate','house','#8DB33A','c','Rows of identical houses with identical gardens, apart from number nine, which has a gnome.','Build Housing Estates.',colB('housing')],
  ['mv-cathedral','The Cathedral in Matchsticks','cathedral','#C9961A','r','Forty thousand matchsticks and one very steady bishop. No naked flames in this gallery.','A wonder raised to the heavens.',colB('cathedral')],
  ['mv-library','The Great Library, Bound','book','#5A2D82','r','A model whose shelves hold real books, each a quarter of an inch tall and overdue.','A wonder for the learned.',colB('library')],
  ['mv-colossus','The Colossus Paperweight','statuette','#B8862B','r','A bronze model of the Colossus, sold in the harbour gift shop. The real one cost more.','A wonder that looks out to sea.',colB('colossus')],
  ['mv-wall','A Section of the Great Wall','wall','#8A8F80','r','One crenellation’s worth, to scale. Visitors are asked not to defend it.','A wonder to keep the neighbours out.',colB('wall')],
  ['mv-spaceport','The Space Port Launch Model','rocket','#E9E4D8','l','It has been counting down since the museum opened. Staff are no longer sure what happens at zero.','The greatest wonder of all points upwards.',colB('spaceport')]]},
 {id:'engines',n:'Engines of Progress',d:'The machinery of a modern nation, oiled, labelled and switched off at the wall.',u:['c-bee'],fx:{sci:1},items:[
  ['en-farm','The Seed Drill','wheat','#C9961A','c','Plants seeds in perfectly straight lines, which the crows find very convenient.','Build Farm Estates.',colB('farm')],
  ['en-sawmill','The Steam Saw','saw','#9AA3AA','c','Cuts timber at a speed that once frightened a royal commission into early retirement.','Build a Sawmill.',colB('sawmill')],
  ['en-mine','The Miner’s Lamp','lamp','#B8862B','c','Still smells faintly of iron and of the canary’s opinion.','Build an Iron Mine.',colB('mine')],
  ['en-oilwell','The Nodding Donkey','pump','#3B3530','u','A model oil pump that nods at visitors, who generally nod back.','Build Oil Wells.',colB('oilwell')],
  ['en-factory','The Spinning Jenny','gear','#7D8288','c','The first machine in your first factory, named after the foreman’s aunt, who also span.','Build a Factory.',colB('factory')],
  ['en-university','The Brass Orrery','orrery','#C9A227','c','A clockwork model of the heavens from the University. The planets run four minutes late, like the lecturers.','Build a University.',colB('university')],
  ['en-hospital','The Stethoscope','stethoscope','#2E8B6A','c','Listened to the first heartbeat in the new Hospital, and to a great deal of complaining since.','Build a Hospital.',colB('hospital')],
  ['en-scale','The Architect’s Scale Rule','ruler','#B5A27A','u','Measured fifteen finished buildings and one long argument about a car park.','Finish a good many buildings.',colT('build',15)],
  ['en-patent','The Patent Ledger','book','#2F5DA8','r','Every invention registered while science ran at its peak, including three perpetual motion machines that are still going.','A science so advanced it is nearly magic.',colHi('sci',85)],
  ['en-ai','The Thinking Machine','robot','#6F8A99','u','A box of valves that once ran a ministry. It still sends memos, but only to itself.','Let a machine run the civil service.',colPol('aiCivilService')],
  ['en-moon','A Rock from the Lunar Base','rock','#B0B7BD','r','Brought back from the nation’s lunar base in a box marked ‘fragile, possibly a cheese’.','Reach further than the map.',{f:n=>colPol('moonBase').f(n)||!!(n&&n.sp&&n.sp.moon)}]]},
 {id:'cabinet',n:'Cabinet Curiosities',d:'Mementoes of the people who ran the country, and of the moments they stopped.',u:['e-wave'],fx:{corrupt:-1},items:[
  ['cb-box','The Red Box','case','#B3302A','c','The despatch box of the first minister you sacked. Their sandwiches were still inside.','Sack a minister.',colT('log:sack',1)],
  ['cb-door','The Revolving Door Handle','key','#9C6B3F','u','Taken from the cabinet room door after six sackings had worn it smooth.','Sack ministers, and often.',colT('log:sack',6)],
  ['cb-clock','The Retirement Carriage Clock','clock','#B8862B','u','Presented to a minister on retirement. It has lost a minute a day ever since, out of solidarity.','Keep a minister in office until they retire of old age.',colT('log:retire',1)],
  ['cb-resign','The Resignation Letter','letter','#46606E','u','Two lines long, the second of which is just ‘Hmph’.','A disloyal minister may walk out.',colT('log:resign',1)],
  ['cb-broom','The New Broom','broom','#C27C2C','u','Presented to each new leader on their first day, for the sweeping changes.','Install a new leader.',colT('log:leader',1)],
  ['cb-slide','The Genius’s Slide Rule','ruler','#2F5DA8','u','Belonged to a minister of genuine genius, who used it mostly to stir tea.','Appoint a genius to the cabinet.',colF(n=>!n.npc&&cabTrait(n,'genius'))],
  ['cb-hat','The Showman’s Top Hat','hat','#2B2B2B','u','Worn by a minister who announced the budget with a drum roll. Rabbits withdrawn after an inquiry.','Appoint a showman to the cabinet.',colF(n=>!n.npc&&cabTrait(n,'showman'))],
  ['cb-pencil','The Penny-Pincher’s Ledger','book','#5C8A2E','r','Kept by a Minister of Public Works who saved on everything, including ink, so it is written in pencil.','A thrifty hand in the right ministry.',colF(n=>!n.npc&&cabTrait(n,'penny','wrk'))],
  ['cb-toast','The Loyal Toast','goblet','#C9A227','r','A goblet from the night the whole cabinet was loyal at once. It has not been needed again.','A cabinet of one mind, for once.',colF(n=>{if(n.npc)return false;const c=cabOf(n);return PF_KEYS.every(p=>c[p]&&c[p].lo>=80);})],
  ['cb-memo','The Mislaid Memo','card','#E9E4D8','u','Found down the back of the cabinet room sofa. It holds the solution to everything, if anyone could read the handwriting.','The paperwork of government sometimes turns up in strange places.',colDraw('memo','iss:gov',1/10,30)],
  ['cb-chair','The Leader’s Rocking Chair','chair','#8A5A33','r','Presented to a leader in their late seventies, who has asked several times what it is for.','A leader of advancing years.',colF(n=>!n.npc&&leaderAge(n)>=76)]]},
 {id:'crown',n:'The Crown Jewels',d:'Regalia, warrants and finery of state. Heavily guarded, lightly worn.',u:['p-damask'],fx:{happy:1},items:[
  ['cj-spoon','The Anointing Spoon','spoon','#C9A227','c','Used at the coronation, and afterwards for soup, which the palace says is also traditional.','Restore the monarchy by law.',colPol('monarchy')],
  ['cj-abdication','The Instrument of Abdication','scroll','#46606E','r','Signed when the crown was put away. The pen was kept, in case of a change of heart.','What is crowned may be uncrowned.',colF(n=>!!(n.coll&&n.coll['cj-spoon'])&&!(n.policies&&n.policies.monarchy))],
  ['cj-imperial','The Imperial Crown','crown','#B3302A','u','Heavier than the old crown by exactly the weight of the word ‘Empire’.','Style the nation an empire.',colF(n=>colTitled(n,['Empire','Holy Empire','Tsardom']))],
  ['cj-coronet','The Ducal Coronet','crown','#2F5DA8','u','A modest coronet for a modest realm. It fits most hats.','Style the nation a duchy or a principality.',colF(n=>colTitled(n,['Grand Duchy','Duchy','Principality']))],
  ['cj-signet','The Sultan’s Signet','ring','#2A9D8F','u','Pressed into wax to seal decrees. It also leaves a neat mark on bread rolls.','Style the nation a sultanate or an emirate.',colF(n=>colTitled(n,['Sultanate','Emirate']))],
  ['cj-tiara','The Queendom Tiara','tiara','#B0B7BD','u','Set with forty-one diamonds and one stone that the jeweller swears is also a diamond.','A queen, an empress or a queendom.',colF(n=>colTitled(n,['Queendom'])||/^(Queen|Empress|Grand Duchess|Duchess|Princess|Sultana|Tsarina)$/i.test(n.leader||''))],
  ['cj-sceptre','The Sceptre with the Dove','sceptre','#D4A52A','c','Held by a named monarch at the coronation, and by a footman at all other times.','Keep the crown, and give your monarch a name in Settings.',colF(n=>!!(n.policies&&n.policies.monarchy&&n.ruler))],
  ['cj-jubilee','The Jubilee Mug','mug','#1C4D9E','r','Made to mark ten years of the same monarch. The face on it has aged better than the original.','A long and steady reign.',colF((n,X)=>!n.npc&&!!(n.policies&&n.policies.monarchy)&&typeof n.lt==='number'&&X.now-n.lt>=20*DAY)],
  ['cj-warrant','The Royal Warrant','seal','#8E1B2F','u','Granted to a portrait painter for services to the royal profile. The painter has since been asked to stop.','A crowned head, hung in every office.',colF(n=>!!(n.policies&&n.policies.monarchy&&n.policies.leaderPortraits))],
  ['cj-mitre','The Orb of Church and State','orb','#6A3DB3','u','One orb for the church and one for the state, kept on the same cushion to avoid arguments.','Bind the crown to the church.',colF(n=>!!(n.policies&&n.policies.monarchy&&n.policies.stateReligion))],
  ['cj-banner','The Crowned Banner','flag','#C9961A','c','A banner bearing the crown emblem, flown over the palace and once, briefly, upside down.','Put a crown on the national flag.',colF(n=>!!(n.flag&&n.flag.e==='crown'))]]},
 {id:'nature',n:'Natural History',d:'Specimens from the nation’s own land, pressed, pinned and labelled in a Latin nobody checked.',u:['p-topo'],fx:{env:1},items:[
  ['nh-wheat','A Pressed Ear of Wheat','wheat','#D9A42B','c','From the national farmland, pressed flat in the herbarium. It is the most photographed wheat in the Reach.','Hold eight hexes of farmland.',colGeo(0,8)],
  ['nh-oak','An Oak Gall','acorn','#6B8E3A','c','A growth on an oak in your forests, which naturalists find fascinating and the oak considers private.','Hold six hexes of forest.',colGeo(1,6)],
  ['nh-orchid','The Marsh Orchid','flower','#B4539B','u','Grows only in your marshes, smells only of marsh, and is admired mainly from a distance.','Hold a good stretch of marsh.',colGeo(2,4)],
  ['nh-rose','The Desert Rose','crystal','#E0A06A','u','Not a rose, and not from a desert, but from the dry steppe. The label was printed before anyone checked.','Hold a good stretch of dry steppe.',colGeo(3,4)],
  ['nh-ammonite','The Hill Ammonite','fossil','#A68A64','c','A fossil from the hills, coiled like a snail that has heard bad news.','Hold six hexes of hills.',colGeo(4,6)],
  ['nh-crystal','The Mountain Crystal','crystal','#9DB8D9','u','Prised from a mountainside, and cloudy where the climber breathed on it.','Hold a good stretch of mountains.',colGeo(5,4)],
  ['nh-eel','A Polder Eel, in a Jar','jar','#5E7D4C','r','Caught in a ditch on land that used to be sea. It looks deeply confused about this, as do we.','Something that swims where the sea used to be.',colGeo(6,3)],
  ['nh-shell','The Scallop Shell','shell','#E0A06A','c','Picked up on the national coastline. Hold it to your ear and you can hear the Treasury complaining about sea walls.','Hold eight coastal hexes.',colF(n=>!!(n.geo&&n.geo.co>=8))],
  ['nh-stuffed','The Stuffed {A}','animal','#9C6B3F','u','The national {A}, preserved by a taxidermist with more enthusiasm than skill. It looks surprised, which experts say is accurate.','Make the nation greener than most.',colHi('env',75)],
  ['nh-herbarium','The Complete Herbarium','book','#3E9B5C','l','A specimen from every kind of land the nation holds, from farmland to mountain top. The binder ran out of pages, then of patience.','Every kind of land, under one flag.',colF(n=>[0,1,2,3,4,5].every(j=>colGeoB(n,j)>=2))],
  ['nh-globe','The Great Expanse','globe','#3A8FD1','r','A globe on which your nation can be seen without a magnifying glass.','A land of a hundred hexes, or more.',colF(n=>!!(n.geo&&n.geo.h>=100))]]},
 {id:'miles',n:'Milestone Medallions',d:'Struck by the national mint each time the population passed a mark worth remembering, and each time the nation survived another year.',u:['e-anchor'],fx:{health:1},items:[
  ['mi-township','The Township Medallion','medallion','#B5A27A','c','Struck for five million people. Each of them was promised a medallion, and the mint is working on it.','Found the nation.',colMile(0)],
  ['mi-small','The Small State Medallion','medallion','#9AA3AA','c','Awarded at six million citizens, or ‘Small State’, which the citizens felt was a little personal.','Reach six million people.',colMile(1)],
  ['mi-nation','The Nation Medallion','medallion','#B8862B','c','Eight and a half million people, and a proper Nation at last. The half million insisted on being counted.','Reach eight and a half million people.',colMile(3)],
  ['mi-regional','The Regional Power Medallion','medallion','#2A9D8F','u','Fifteen million people, and suddenly the neighbours are much more polite on the telephone.','Become a regional power.',colMile(6)],
  ['mi-great','The Great Power Medallion','medallion','#6A3DB3','r','Thirty-five million citizens. The medallion is the size of a dinner plate and is used as one at state banquets.','A great many people.',colMile(9)],
  ['mi-super','The Superpower Medallion','medallion','#D4A52A','l','One hundred million people. The mint struck it in solid gold and then had to be talked down.','Few nations ever grow this large.',colMile(12)],
  ['mi-year','The First Anniversary Medal','medal','#3E9B5C','c','Marks the nation’s first full year. The cake was smaller than the speech.','Keep the nation going through its first year.',colAge(2)],
  ['mi-tenth','The Tenth Anniversary Medal','medal','#7D8288','u','Ten years of statehood, struck in tin, the traditional material for ten years of statehood.','Keep the nation going for ten years.',colAge(20)],
  ['mi-jubilee','The Golden Jubilee Medal','medal','#C9A227','r','Fifty years of {N}. The ribbon is in the national colours, faded exactly as much as the national memory.','A nation of many years.',colAge(100)]]},
 {id:'odd',n:'Oddities',d:'Things the nation did that nobody can quite explain, kept behind glass in case they happen again.',u:['c-fish'],fx:{weird:1},items:[
  ['od-clock','The Ten-Hour Clock','clock','#2F5DA8','u','From the days of decimal time. Lunch was at five past four, which was the middle of the morning.','Change the way the nation tells the time.',colPol('decimalTime')],
  ['od-bell','The Cat Curfew Bell','bell','#C27C2C','u','Rung at nine every evening to send the cats home. The cats took it as a dinner bell.','Put the nation’s cats under curfew.',colPol('catCurfew')],
  ['od-hat','The Regulation Hat','hat','#5A2D82','u','The national headwear, in the approved height. Anything taller needed a permit and a chin strap.','Make a hat the law.',colPol('hats')],
  ['od-glove','The Duelling Glove','glove','#8E1B2F','r','Thrown down at the first legal duel, then picked up again by its owner, who had only the one pair.','Settle disputes the old-fashioned way.',colPol('legalDuelling')],
  ['od-rod','The Rain-Maker’s Lever','lever','#3A8FD1','r','The control lever of the weather programme. Pulled once for rain; the rest of the summer is still being negotiated.','Take charge of the sky.',colPol('weatherControl')],
  ['od-names','The Register of Approved Names','book','#B5653A','u','Every permitted baby name, in alphabetical order. The last page is left blank, in case of twins.','Decide what parents may call their children.',colPol('nameRegister')],
  ['od-teapot','The Anarchist’s Teapot','teapot','#2B2B2B','r','Belonged to nobody, served everybody, and was never once washed up.','Let the state wither away entirely.',colF(n=>(n.s&&classify(n.s)==='Anarchy')||(n.log||[]).some(l=>l.k==='cat'&&l.b==='Anarchy'))],
  ['od-chameleon','The Chameleon in Formaldehyde','jar','#3E9B5C','r','Kept to mark a nation reclassified more often than it changed its socks. It is currently grey.','Change the nation’s character, again and again.',colT('log:cat',8)],
  ['od-object','The Unexplained Object','orb','#7B5BC4','u','Delivered to the Ministry after a weird decision, with no note. It hums when the Finance Minister enters the room.','Strange decisions sometimes leave strange things behind.',colDraw('object','iss:weird',1/6,20)],
  ['od-grin','The Perpetual Grin','mask','#E4B83C','r','A plaster cast of a citizen’s smile at the height of national happiness. It has not stopped since.','A nation as happy as it can be.',colHi('happy',92)],
  ['od-gloom','The Jar of Gloom','jar','#6F6A75','u','Collected during the nation’s unhappiest week. Do not open; it is very grey inside.','Let happiness fall very low.',colLo('happy',15)],
  ['od-sock','The Odd Sock','sock','#D1495B','r','The official odd sock of the nation’s weirdest year, displayed alone. Its partner is believed to be in a parallel budget.','Become the strangest place in the Reach.',colHi('weird',85)]]},
 {id:'folk',n:'Folk Art',d:'Crafts, songs and souvenirs of the national culture, chosen by a committee that could not agree on one, so chose them all.',u:['e-tree'],fx:{culture:1},items:[
  ['fo-recipe','The Recipe Card','card','#C27C2C','c','The national dish, {DISH}, in a grandmother’s hand. Two steps are illegible and three just say ‘enough’.','Choose a national dish in Settings.',colF(n=>!!n.dish)],
  ['fo-anthem','The Anthem Score','music','#1C4D9E','c','The national anthem, with the high note crossed out by a committee of baritones.','Give the nation an anthem in Settings.',colF(n=>!!n.anthem)],
  ['fo-phrase','The Phrasebook','book','#D1495B','c','Useful phrases in the national language, from ‘where is the ministry’ to ‘that is not what I ordered’.','Name the national language in Settings.',colF(n=>!!n.lang)],
  ['fo-candle','The Votive Candle','candle','#E9E4D8','c','Lit in the national faith for luck in the next budget. It has burned very low.','Name the national faith in Settings.',colF(n=>!!n.faith)],
  ['fo-mascot','The Knitted Mascot','animal','#2A9D8F','c','A knitted {A} in the national team’s colours. It has attended every match and won none of them.','Choose a national sport in Settings.',colF(n=>!!n.sport)],
  ['fo-thimble','The Flag-Maker’s Thimble','thimble','#B0B7BD','c','Worn while sewing the new national flag. It saved the seamstress from forty-one pricks, and her opinion of the design from none.','Adopt a new national flag.',colT('log:flag',1)],
  ['fo-chronicle','The Illuminated Chronicle','book','#B8862B','u','The nation’s story in its own words, with gold leaf on the capitals and some creative history in between.','Write the nation’s lore on the Statistics page.',colF(n=>!!n.lore&&Object.keys(n.lore).length>=3)],
  ['fo-grant','The Arts Council Grant','letter','#7B5BC4','u','Awarded to a poet for a poem about the arts council. It was very well received by the arts council.','Give the arts a council of their own.',colPol('artsCouncil')],
  ['fo-ballad','The Ballad Broadside','scroll','#9C6B3F','u','A printed ballad about fifteen cultural decisions, sung in taverns to a tune that does not fit.','Make a great many decisions about culture and leisure.',colT('iss:culture',15)],
  ['fo-plate','The Painted Plate','plate','#2F5DA8','r','Hand-painted at the height of the national culture. Far too fine to eat from, so it holds paperclips.','A golden age of culture.',colHi('culture',85)],
  ['fo-poster','The Festival Poster','poster','#E07A2F','r','From the year every hotel was full. It promised sunshine and was technically right for an afternoon.','Become the Reach’s favourite holiday.',colHi('tour',85)],
  ['fo-verse','The Lost Verse','quill','#5A2D82','u','A verse of the anthem nobody remembered writing, found in a drawer after a cultural decision. Choirs now sing it under protest.','Cultural decisions sometimes turn up forgotten things.',colDraw('verse','iss:culture',1/8,24)]]}
];
/* Coins of the Reach outside Meridian: the eight coins written above are Meridian's computer nations', which no other
   region has, so its set could never be finished elsewhere. A region's own computer nations (four to eight) each give
   one instead, under the same keys in order: a coin found in one region is still the nth coin in another. */
const COL_COIN_KEYS=['co-vellmark','co-oskaloo','co-brennoch','co-karvesk','co-lucanto','co-tarrow','co-marrowmere','co-ilsund'];
if(!REG_MER){
  const s=COL_SETS.find(s=>s.id==='coins'),words=['Mark','Crown','Florin','Thaler','Ducat','Shilling','Real','Penny'];
  const mer=new Map(s.items.filter(x=>COL_COIN_KEYS.includes(x[0])).map(x=>[x[0],x]));
  const mine=NPCS.slice(0,COL_COIN_KEYS.length).map((x,i)=>{const m=mer.get(COL_COIN_KEYS[i]);
    return [COL_COIN_KEYS[i],`The ${x.name} ${words[i]}`,m?m[2]:'coin',m?m[3]:'#C9A227','c',`A coin of ${x.name}, struck at its treasury and handed over with the first trade or letter between your nations.`,`Trade with ${x.name}, or write to it.`,colCoin(x.id)];});
  const at=s.items.findIndex(x=>COL_COIN_KEYS.includes(x[0]));
  s.items=s.items.filter(x=>!COL_COIN_KEYS.includes(x[0]));s.items.splice(at,0,...mine);
}
const COL_ITEMS=[],COL_BY_ID={},COL_SET_BY_ID={};
for(const s of COL_SETS){COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,n,g,c,r,l,h,q])=>{const a={id,set:s.id,n,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}
/* titles for the number of sets completed */
const COL_TITLES=[['t-curator',4],['t-collector',9],['t-antiquarian',COL_SETS.length]];
/* glyphs: 48 by 48 drawings in three tones, $b the artefact's colour, $d a dark shade for outlines and
   $l a pale one for highlights. A silhouette draws every tone in one flat colour. */
const COL_GEAR=(n,ro,ri)=>{let d='';for(let i=0;i<n*2;i++){const a=Math.PI*i/n,r=i%2?ri:ro,a1=a-Math.PI/n*0.42,a2=a+Math.PI/n*0.42;d+=(i?'L':'M')+(24+r*Math.cos(a1)).toFixed(1)+' '+(24+r*Math.sin(a1)).toFixed(1)+'L'+(24+r*Math.cos(a2)).toFixed(1)+' '+(24+r*Math.sin(a2)).toFixed(1);}return d+'Z';};
const COL_G={
 stamp:'<rect x="10" y="6" width="28" height="36" rx="1" fill="$l" stroke-dasharray="2.2 1.9"/><rect x="14" y="10" width="20" height="22" fill="$b" stroke="none"/><circle cx="28" cy="16" r="3.2" fill="$l" stroke="none"/><path d="M14 30l6-7 4 4 3-3 7 6" fill="none" stroke="$l"/><path d="M15 37h7M28 37h5" stroke-width="2"/>',
 coin:'<circle cx="24" cy="24" r="17" fill="$b"/><circle cx="24" cy="24" r="12.6" stroke="$l" stroke-width="1.2" stroke-dasharray="1 2.4"/><path d="M24 15.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z" fill="$l" stroke="$d" stroke-width="1"/>',
 medal:'<path d="M15 4h8l4 15h-8zM33 4h-8l-4 15h8z" fill="$l"/><path d="M19 4l4 15M29 4l-4 15" stroke-width="1"/><circle cx="24" cy="31" r="11" fill="$b"/><circle cx="24" cy="31" r="7" stroke="$l" stroke-width="1.4"/><path d="M24 27v8M21 29l3-2" stroke="$l" stroke-width="1.6"/>',
 medallion:'<circle cx="24" cy="7.5" r="3"/><circle cx="24" cy="26" r="16" fill="$b"/><circle cx="24" cy="26" r="11" fill="$l" stroke="none" opacity=".35"/><path d="M14.5 29c1.3 4.5 4.8 7.6 9.5 8M33.5 29c-1.3 4.5-4.8 7.6-9.5 8M15 24c.3-4 2.2-7 5-8.6M33 24c-.3-4-2.2-7-5-8.6" stroke="$l" stroke-width="1.5"/><path d="M24 20.5l1.8 3.7 4 .5-3 2.8.8 4-3.6-2-3.6 2 .8-4-3-2.8 4-.5z" fill="$l" stroke="none"/>',
 scroll:'<path d="M13 11h22v26H13z" fill="$l"/><rect x="9" y="7" width="30" height="6" rx="3" fill="$b"/><rect x="9" y="35" width="30" height="6" rx="3" fill="$b"/><path d="M17 18h14M17 22h14M17 26h9" stroke-width="1.2"/><circle cx="30.5" cy="30" r="3.4" fill="$b"/>',
 letter:'<rect x="7" y="12" width="34" height="24" rx="1.5" fill="$l"/><path d="M7.5 13l16.5 12.5 16.5-12.5M7.5 35.5l12-10M40.5 35.5l-12-10" stroke-width="1.3"/><circle cx="24" cy="25.5" r="4.4" fill="$b"/><path d="M22 25.5h4" stroke="$l" stroke-width="1.2"/>',
 bottle:'<rect x="20.5" y="3" width="7" height="5" rx="1" fill="$d"/><path d="M21 8h6v5c0 2 6 4 6 9v17a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V22c0-5 6-7 6-9z" fill="$l"/><path d="M15.3 30c4-2 8 2 17.4-1V39a3 3 0 0 1-3 3H18.3a3 3 0 0 1-3-3z" fill="$b" stroke="none"/><path d="M19 19c0 3-1 6-1 9" stroke="#fff" stroke-opacity=".7"/>',
 jar:'<rect x="12" y="8" width="24" height="7" rx="1.5" fill="$d"/><path d="M14 15h20v23a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="$l"/><path d="M14.4 27c3-3 6 2 9-1s6 1 10.2-1V38a4 4 0 0 1-4 3.6H18.4a4 4 0 0 1-4-3.6z" fill="$b" stroke="none"/><path d="M17.5 19v8" stroke="#fff" stroke-opacity=".7"/>',
 flag:'<path d="M13 5v38" stroke-width="2.6"/><path d="M14 8c6-3 11 3 20 0v16c-9 3-14-3-20 0z" fill="$b"/><path d="M14 16c6-3 11 3 20 0" stroke="$l" stroke-width="1.2"/><path d="M8 43h10" stroke-width="2.6"/><circle cx="13" cy="4.5" r="1.8" fill="$d"/>',
 specimen:'<path d="M12 40V22a12 12 0 0 1 24 0v18z" fill="$l" fill-opacity=".55"/><circle cx="24" cy="8.5" r="1.8" fill="$d"/><path d="M24 39V24M24 32c-5-1-7-5-7-8 4 0 7 3 7 8zM24 28c5-1 7-5 7-8-4 0-7 3-7 8z" fill="$b"/><rect x="9" y="39" width="30" height="4" rx="1" fill="$d"/><path d="M16 20c1-3 3-5 5-6" stroke="#fff" stroke-opacity=".75"/>',
 rock:'<path d="M9 31c-1-8 5-17 14-18 7-1 16 4 16 13 0 8-7 13-15 13-9 0-14-2-15-8z" fill="$b"/><circle cx="19" cy="25" r="3" fill="$d" stroke="none" opacity=".45"/><circle cx="29" cy="30" r="2.2" fill="$d" stroke="none" opacity=".45"/><circle cx="28" cy="20" r="1.6" fill="$d" stroke="none" opacity=".45"/><path d="M14 22c2-3 5-5 8-5" stroke="$l"/>',
 ticket:'<path d="M5 15h38v6a3 3 0 0 0 0 6v6H5v-6a3 3 0 0 0 0-6z" fill="$l"/><path d="M15 15v18" stroke-dasharray="2 2"/><path d="M20 21h16M20 25.5h11" stroke="$b" stroke-width="2.4"/><circle cx="10" cy="24" r="2.2" fill="$b" stroke="none"/>',
 wheat:'<path d="M24 44V12" stroke-width="2"/><g fill="$b">'+[14,20,26,32].map(y=>`<ellipse cx="19.5" cy="${y}" rx="3.2" ry="5" transform="rotate(-35 19.5 ${y})"/><ellipse cx="28.5" cy="${y}" rx="3.2" ry="5" transform="rotate(35 28.5 ${y})"/>`).join('')+'</g><ellipse cx="24" cy="8" rx="2.6" ry="4.6" fill="$l"/>',
 feather:'<path d="M37 5C23 8 14 20 13 36l3 1C30 35 38 21 37 5z" fill="$l"/><path d="M35 9C27 13 20 22 17 33" stroke="$b" stroke-width="2"/><path d="M11 43l7-11" stroke-width="2"/><path d="M22 28l-5-1M25 23l-4-2M28 18l-3-3M24 31l5 1M28 26l5-1" stroke="$b" stroke-width="1.1"/>',
 boot:'<path d="M15 5h11v20l10 5c3 1.5 5 4 5 7v4H13V8z" fill="$b"/><path d="M13 36h28" stroke="$l" stroke-width="2"/><path d="M17 12h7M17 17h7M17 22h7" stroke="$l" stroke-width="1.4"/><path d="M13 41h28" stroke-width="2.4"/>',
 tablet:'<path d="M14 41V13c0-5 4-8 10-8s10 3 10 8v28z" fill="$b"/><path d="M19 15h10M19 20h10M19 25h7" stroke="$l" stroke-width="1.6"/><path d="M21 32l3-3 3 3-3 3z" fill="$l" stroke="none"/><path d="M8 42h32" stroke-width="2.2"/>',
 statuette:'<circle cx="24" cy="12" r="6.5" fill="$b"/><path d="M13 31c0-7 5-12 11-12s11 5 11 12z" fill="$b"/><rect x="15" y="31" width="18" height="8" fill="$l"/><rect x="12" y="39" width="24" height="4" fill="$l"/><path d="M21 10.5h1M26 10.5h1" stroke="$l" stroke-width="1.8"/>',
 bell:'<path d="M22 6a2 2 0 0 1 4 0"/><path d="M24 7c-7 0-10 6-10 12v8l-4 6h28l-4-6v-8c0-6-3-12-10-12z" fill="$b"/><circle cx="24" cy="37" r="3.2" fill="$l"/><path d="M18 18c0-3 2-6 4-7" stroke="$l" stroke-width="1.6"/><path d="M11 30h26" stroke="$l" stroke-width="1"/>',
 compass:'<circle cx="24" cy="24" r="17" fill="$l"/><circle cx="24" cy="24" r="13" stroke-width="1"/><path d="M24 11l4 13-4 13-4-13z" fill="$b"/><path d="M24 11l4 13h-8z" fill="$d"/><circle cx="24" cy="24" r="1.6" fill="$l" stroke="none"/><path d="M24 4.5v3M24 40.5v3M4.5 24h3M40.5 24h3" stroke-width="1.6"/>',
 crystal:'<path d="M24 5l7 11-7 26-7-26z" fill="$b"/><path d="M24 5v37M17 16h14" stroke="$l" stroke-width="1"/><path d="M13 19l5 4-2 15-6-12zM35 19l-5 4 2 15 6-12z" fill="$l"/><path d="M8 42h32" stroke-width="2"/>',
 spoon:'<ellipse cx="24" cy="13" rx="7.5" ry="9.5" fill="$b"/><ellipse cx="22" cy="11" rx="2.4" ry="4.4" fill="$l" stroke="none"/><path d="M24 22.5V44" stroke-width="3.2"/><path d="M24 22.5V44" stroke="$b" stroke-width="1.4"/>',
 dividers:'<circle cx="24" cy="7" r="3.6" fill="$b"/><path d="M22.6 10L13 41M25.4 10L35 41" stroke-width="3"/><path d="M22.6 10L13 41M25.4 10L35 41" stroke="$b" stroke-width="1.2"/><path d="M11 36a16 16 0 0 1 26 0" stroke="$b" stroke-dasharray="2 2"/>',
 gavel:'<rect x="15" y="9" width="20" height="10" rx="2" transform="rotate(-35 25 14)" fill="$b"/><path d="M27 18l-14 17" stroke-width="3.4"/><path d="M27 18l-14 17" stroke="$l" stroke-width="1.4"/><rect x="24" y="36" width="18" height="5" rx="1.5" fill="$l"/>',
 rook:'<path d="M13 8h5v4h3.5V8h5v4H30V8h5v9l-4 4v13l3 4v3H14v-3l3-4V21l-4-4z" fill="$b"/><path d="M17 21h14M17 34h14" stroke="$l" stroke-width="1.4"/><path d="M21 25v5" stroke="$l" stroke-width="1.6"/><path d="M10 43h28" stroke-width="2.2"/>',
 kettlebell:'<path d="M15.5 22c0-8 4-13 8.5-13s8.5 5 8.5 13" stroke-width="4.4"/><path d="M15.5 22c0-8 4-13 8.5-13s8.5 5 8.5 13" stroke="$b" stroke-width="2"/><circle cx="24" cy="30" r="12" fill="$b"/><path d="M17.5 26c1-3 3.4-5 6-5.4" stroke="$l" stroke-width="1.8"/><path d="M19 32h10" stroke="$l" stroke-width="1.4"/><path d="M11 43h26" stroke-width="2.2"/>',
 bugle:'<path d="M8 22c6 0 12-2 18-6l12-7v26l-12-7c-6-4-12-6-18-6z" fill="$b"/><path d="M8 20v4" stroke-width="3"/><ellipse cx="38" cy="22" rx="3" ry="13" fill="$l"/><path d="M14 30c3 6 13 6 16-1" stroke-width="1.6"/><path d="M14 28c3 4 4 6 2 10" stroke="$b" stroke-width="2"/>',
 map:'<path d="M6 12l11-4 14 4 11-4v28l-11 4-14-4-11 4z" fill="$l"/><path d="M17 8v28M31 12v28" stroke-width="1.1"/><path d="M10 30c4-7 8 0 12-6s8 2 12-7" stroke="$b" stroke-width="2.2" stroke-dasharray="2.6 2.2"/><path d="M34 13l4 4m0-4l-4 4" stroke="$b" stroke-width="2"/>',
 music:'<rect x="8" y="7" width="32" height="34" rx="1.5" fill="$l"/><path d="M12 14h24M12 18h24M12 22h24M12 26h24M12 30h24" stroke-width=".9"/><circle cx="19" cy="26.5" r="2.6" fill="$b" stroke="none"/><circle cx="29" cy="22.5" r="2.6" fill="$b" stroke="none"/><path d="M21.4 26V13l10 -3v12.5" stroke="$b" stroke-width="1.6"/><path d="M12 35h18" stroke-width="1.4"/>',
 seal:'<path d="M24 6l3.5 3 4.5-.8 1.6 4.3 4.3 1.6-.8 4.5 3 3.5-3 3.5.8 4.5-4.3 1.6-1.6 4.3-4.5-.8L24 42l-3.5-3-4.5.8-1.6-4.3-4.3-1.6.8-4.5-3-3.5 3-3.5-.8-4.5 4.3-1.6 1.6-4.3 4.5.8z" fill="$b"/><circle cx="24" cy="24" r="9.5" stroke="$l" stroke-width="1.4"/><path d="M19.5 24l3 3 6-6" stroke="$l" stroke-width="2.2"/>',
 badge:'<path d="M15 3l9 11 9-11" stroke="$b" stroke-width="3"/><rect x="12" y="14" width="24" height="29" rx="2.5" fill="$l"/><circle cx="24" cy="25" r="5.5" fill="$b"/><path d="M17 35h14M17 39h9" stroke-width="1.3"/>',
 chain:'<g fill="none">'+[0,1,2,3].map(i=>`<rect x="${6+i*8.5}" y="${i%2?20:17}" width="12" height="${i%2?8:14}" rx="${i%2?4:6}" stroke="$d" stroke-width="3.6"/><rect x="${6+i*8.5}" y="${i%2?20:17}" width="12" height="${i%2?8:14}" rx="${i%2?4:6}" stroke="$b" stroke-width="1.8"/>`).join('')+'</g>',
 tripod:'<rect x="11" y="9" width="26" height="8" rx="2" transform="rotate(-12 24 13)" fill="$b"/><circle cx="34.5" cy="10.8" r="2.8" fill="$l"/><path d="M24 17l-9 25M24 17l9 25M24 17v25" stroke-width="2.2"/><path d="M19 24h10" stroke="$b" stroke-width="2"/>',
 book:'<path d="M8 10h14c1.5 0 2 1 2 2v29c0-1-.5-2-2-2H8z" fill="$b"/><path d="M40 10H26c-1.5 0-2 1-2 2v29c0-1 .5-2 2-2h14z" fill="$b"/><path d="M12 16h7M12 20h7M12 24h5M29 16h7M29 20h7M29 24h5" stroke="$l" stroke-width="1.3"/><path d="M8 39h14M26 39h14" stroke="$l" stroke-width="1"/>',
 spade:'<path d="M18 5h12" stroke-width="3.4"/><path d="M24 5v22" stroke-width="3.4"/><path d="M24 5v22M18 5h12" stroke="$l" stroke-width="1.4"/><path d="M15 26h18v8c0 5-4 9-9 9s-9-4-9-9z" fill="$b"/><path d="M19 30v5" stroke="$l" stroke-width="1.4"/>',
 ring:'<circle cx="24" cy="29" r="12" stroke-width="6"/><circle cx="24" cy="29" r="12" stroke="$b" stroke-width="3.2"/><path d="M17 12l4-6h6l4 6-7 7z" fill="$l"/><path d="M17 12h14M24 6v13" stroke-width="1"/>',
 sign:'<path d="M22 6h4v37h-4z" fill="$l"/><path d="M9 10h25l5 5-5 5H9z" fill="$b"/><path d="M39 23H14l-5 5 5 5h25z" fill="$b"/><path d="M13 15h16M17 28h16" stroke="$l" stroke-width="1.5"/><path d="M12 13l18 4" stroke="$d" stroke-width="1.4"/><path d="M15 43h18" stroke-width="2"/>',
 key:'<circle cx="14" cy="24" r="8" fill="$b"/><circle cx="14" cy="24" r="3" fill="$l"/><path d="M22 22h20v4H22zM34 26h3v6h-3zM39 26h3v4h-3z" fill="$b"/>',
 bean:'<path d="M17 9c8-4 19 3 19 14 0 10-7 17-15 16-6-1-8-6-6-10 2-5 0-8-2-11-2-4 0-7 4-9z" fill="$b"/><path d="M27 15c3 3 3 8 0 12" stroke="$l" stroke-width="1.8"/>',
 purse:'<path d="M14 18c-4 4-6 10-6 14 0 6 6 10 16 10s16-4 16-10c0-4-2-10-6-14z" fill="$b"/><path d="M14 18c3-2 7-3 10-3s7 1 10 3" stroke-width="2"/><path d="M17 15l-3-7h20l-3 7" fill="$l"/><path d="M18 18c2 1 10 1 12 0" stroke="$l" stroke-width="1.6"/><circle cx="24" cy="30" r="4" fill="$l"/>',
 ingot:'<path d="M6 34l7-14h22l7 14z" fill="$b"/><path d="M13 20l3 5h16l3-5" stroke="$l" stroke-width="1.4"/><path d="M16 25L9 34M32 25l7 9" stroke-width="1"/><path d="M19 29h10" stroke="$l" stroke-width="1.6"/>',
 bundle:'<rect x="8" y="12" width="30" height="20" rx="1" fill="$l" transform="rotate(-6 23 22)"/><rect x="10" y="17" width="30" height="20" rx="1" fill="$l"/><path d="M10.5 17.5l14.5 10 14.5-10" stroke-width="1.1"/><path d="M25 17v20M10 27h30" stroke="$b" stroke-width="2.4"/><path d="M22 24c-3-3-6-1-3 3m9-3c3-3 6-1 3 3" stroke="$b" stroke-width="1.6"/>',
 card:'<rect x="8" y="9" width="32" height="30" rx="1.5" fill="$l"/><path d="M12 15h16" stroke="$b" stroke-width="2.6"/><path d="M12 21h24M12 25h24M12 29h18M12 33h12" stroke-width="1"/>',
 moustache:'<path d="M24 21c-3-5-8-7-12-4-3 2-4 7-9 6 2 7 11 7 15 3 3-2 5-4 6-5 1 1 3 3 6 5 4 4 13 4 15-3-5 1-6-4-9-6-4-3-9-1-12 4z" fill="$b"/><path d="M14 20c-2 1-3 3-4 4M34 20c2 1 3 3 4 4" stroke="$l" stroke-width="1.2"/><rect x="17" y="31" width="14" height="9" rx="1" fill="$l"/><path d="M20 34.5h8" stroke-width="1"/>',
 case:'<rect x="6" y="15" width="36" height="24" rx="2.4" fill="$b"/><path d="M18 15v-4h12v4" stroke-width="2"/><path d="M6 25h36" stroke="$l" stroke-width="1.4"/><rect x="21" y="22" width="6" height="6" rx="1" fill="$l"/>',
 periscope:'<path d="M12 6h14v8h-6v27h-8z" fill="$b"/><rect x="26" y="6" width="5" height="8" fill="$l"/><path d="M26 6l5 8" stroke-width="1"/><rect x="9" y="38" width="14" height="5" rx="1" fill="$l"/><path d="M15 18v18" stroke="$l" stroke-width="1.4"/>',
 camera:'<rect x="6" y="15" width="36" height="23" rx="3" fill="$b"/><rect x="11" y="10" width="10" height="6" rx="1" fill="$b"/><circle cx="26" cy="26.5" r="7.5" fill="$l"/><circle cx="26" cy="26.5" r="3.4" fill="$d"/><circle cx="36" cy="19.5" r="1.6" fill="$l" stroke="none"/>',
 pen:'<path d="M34 5l9 9-22 22-11 3 3-11z" fill="$b"/><path d="M13 28l7 7M29 10l9 9" stroke="$l" stroke-width="1.5"/><path d="M10 39l3-3" stroke-width="1.6"/><path d="M5 43c4-1 6-2 7-4" stroke-width="1.2"/>',
 radio:'<rect x="7" y="16" width="34" height="23" rx="3" fill="$b"/><circle cx="18" cy="27.5" r="6.5" fill="$l"/><circle cx="18" cy="27.5" r="2.4" fill="$d" stroke="none"/><path d="M29 23h8M29 27.5h8M29 32h8" stroke="$l" stroke-width="1.6"/><path d="M14 16L30 5" stroke-width="1.6"/><circle cx="30" cy="5" r="1.6" fill="$d"/>',
 gear:'<path d="'+COL_GEAR(9,18,14)+'" fill="$b"/><circle cx="24" cy="24" r="8" fill="$l"/><circle cx="24" cy="24" r="3" fill="$d" stroke="none"/><path d="M24 16v-2M24 34v-2M16 24h-2M34 24h-2" stroke-width="1"/>',
 saw:'<path d="'+COL_GEAR(16,18,15)+'" fill="$l"/><circle cx="24" cy="24" r="11" fill="$b"/><circle cx="24" cy="24" r="3" fill="$l"/><path d="M24 13v6M24 29v6M13 24h6M29 24h6" stroke="$l" stroke-width="1"/>',
 model:'<path d="M7 18L24 7l17 11z" fill="$b"/><rect x="9" y="18" width="30" height="3.4" fill="$b"/><path d="M13 22v13M19 22v13M29 22v13M35 22v13" stroke-width="2.6"/><path d="M13 22v13M19 22v13M29 22v13M35 22v13" stroke="$l" stroke-width="1"/><rect x="7" y="35" width="34" height="4" fill="$b"/><rect x="4" y="39" width="40" height="4" fill="$l"/><circle cx="24" cy="14" r="2" fill="$l" stroke="none"/>',
 mask:'<path d="M9 9c10 4 20 4 30 0 0 15-4 27-15 29C13 36 9 24 9 9z" fill="$b"/><path d="M14.5 18.5c2-2.4 4.6-2.4 6.6 0M26.9 18.5c2-2.4 4.6-2.4 6.6 0" stroke="$l" stroke-width="2"/><path d="M16 25c4 6 12 6 16 0" stroke="$l" stroke-width="2.2"/><path d="M12 13c2 1 4 1.4 6 1.6" stroke="$l" stroke-width="1"/>',
 anchor:'<circle cx="24" cy="9" r="4" stroke-width="2.6"/><path d="M24 13v28M16 19h16" stroke-width="3"/><path d="M8 28c0 8 7 13 16 13s16-5 16-13" stroke-width="3"/><path d="M24 13v28M16 19h16M8 28c0 8 7 13 16 13s16-5 16-13" stroke="$b" stroke-width="1.4"/><path d="M5 30l3-4 3 4M37 30l3-4 3 4" stroke-width="2"/>',
 tower:'<path d="M13 43V16h22v27z" fill="$b"/><path d="M11 10h4v4h4v-4h4v4h4v-4h4v4h4v-4h4v6H11z" fill="$b"/><path d="M20 43v-8a4 4 0 0 1 8 0v8z" fill="$l"/><path d="M18 22h3M27 22h3M13 30h22" stroke="$l" stroke-width="1.4"/>',
 soldier:'<rect x="19" y="4" width="10" height="9" rx="1" fill="$d"/><circle cx="24" cy="16" r="4" fill="$l"/><path d="M17 21h14l-1 13H18z" fill="$b"/><path d="M19 34h4v9h-4zM25 34h4v9h-4z" fill="$d"/><path d="M17 26h14" stroke="$l" stroke-width="1.6"/><path d="M34 12v24" stroke-width="2"/>',
 house:'<path d="M5 24L16 13l11 11v18H5z" fill="$b"/><path d="M23 24l11-11 11 11v18H23z" fill="$l"/><rect x="10" y="30" width="5" height="12" fill="$l"/><rect x="29" y="28" width="6" height="6" fill="$b"/><path d="M3 42h42" stroke-width="2"/>',
 cathedral:'<path d="M24 3l4 9H20z" fill="$b"/><rect x="19" y="12" width="10" height="30" fill="$b"/><path d="M8 42V24l5-6 5 6v18M30 42V24l5-6 5 6v18" fill="$l"/><path d="M24 30a3 3 0 0 0-3 3v9h6v-9a3 3 0 0 0-3-3z" fill="$l"/><circle cx="24" cy="21" r="3" fill="$l"/><path d="M5 42h38" stroke-width="2"/>',
 wall:'<path d="M5 20h5v-5h6v5h6v-5h6v5h6v-5h6v5h3v22H5z" fill="$b"/><path d="M5 27h38M5 34h38M13 20v7M25 20v7M37 20v7M19 27v7M31 27v7M13 34v8M25 34v8M37 34v8" stroke="$l" stroke-width="1.1"/>',
 rocket:'<path d="M24 4c6 6 8 13 8 21v10H16V25c0-8 2-15 8-21z" fill="$l"/><circle cx="24" cy="19" r="3.4" fill="$b"/><path d="M16 26l-6 9v5h6zM32 26l6 9v5h-6z" fill="$b"/><path d="M20 35l4 8 4-8z" fill="$b"/><path d="M18 29h12" stroke="$b" stroke-width="1.6"/>',
 lamp:'<path d="M20 13c0-5 8-5 8 0" stroke-width="2"/><path d="M17 13h14l2 6H15z" fill="$b"/><rect x="16" y="19" width="16" height="15" fill="$l"/><path d="M24 30c-3 0-4-2-4-4 0-3 4-6 4-6s4 3 4 6c0 2-1 4-4 4z" fill="$b" stroke="none"/><path d="M16 19v15M32 19v15" stroke-width="2"/><rect x="13" y="34" width="22" height="6" rx="1.5" fill="$b"/>',
 pump:'<path d="M5 42h38" stroke-width="2.2"/><path d="M13 42l7-20 7 20" stroke-width="2.4"/><path d="M13 42l7-20 7 20" stroke="$b" stroke-width="1"/><path d="M6 20l28-7" stroke-width="4"/><path d="M6 20l28-7" stroke="$b" stroke-width="2"/><path d="M33 9c5-1 8 2 9 6l-6 2z" fill="$b"/><path d="M39 17v25" stroke-width="2"/><circle cx="20" cy="17" r="2.4" fill="$l"/>',
 orrery:'<circle cx="24" cy="21" r="6" fill="$b"/><ellipse cx="24" cy="21" rx="18" ry="6.5" stroke-width="1.4"/><circle cx="41" cy="22" r="2.8" fill="$l"/><circle cx="10" cy="25" r="2.2" fill="$l"/><circle cx="30" cy="15.5" r="1.8" fill="$l"/><path d="M24 27v11" stroke-width="2.4"/><path d="M16 43c0-3 4-5 8-5s8 2 8 5z" fill="$b"/>',
 stethoscope:'<path d="M14 5v11a8 8 0 0 0 16 0V5" stroke-width="3"/><path d="M14 5v11a8 8 0 0 0 16 0V5" stroke="$b" stroke-width="1.4"/><path d="M22 24v9a7 7 0 0 0 14 0v-6" stroke-width="3"/><path d="M22 24v9a7 7 0 0 0 14 0v-6" stroke="$b" stroke-width="1.4"/><circle cx="36" cy="24" r="5" fill="$b"/><circle cx="36" cy="24" r="2" fill="$l"/>',
 ruler:'<g transform="rotate(-25 24 24)"><rect x="4" y="18" width="40" height="12" rx="1" fill="$l"/><path d="M8 18v5M12 18v3M16 18v5M20 18v3M24 18v5M28 18v3M32 18v5M36 18v3M40 18v5" stroke-width="1"/><rect x="18" y="25" width="12" height="3" fill="$b" stroke="none"/></g>',
 robot:'<path d="M24 11V6" stroke-width="2"/><circle cx="24" cy="5" r="2" fill="$b"/><rect x="11" y="11" width="26" height="22" rx="3" fill="$b"/><circle cx="18.5" cy="20" r="3.4" fill="$l"/><circle cx="29.5" cy="20" r="3.4" fill="$l"/><path d="M18 27h12" stroke="$l" stroke-width="2" stroke-dasharray="2 1.5"/><path d="M14 33l-3 9h26l-3-9" fill="$l"/>',
 clock:'<path d="M17 10V7h14v3" stroke-width="2"/><rect x="11" y="10" width="26" height="31" rx="2" fill="$b"/><circle cx="24" cy="24" r="9" fill="$l"/><path d="M24 18v6l4 3" stroke-width="1.8"/><path d="M14 37h20" stroke="$l" stroke-width="1.4"/><path d="M8 41h32" stroke-width="2"/>',
 broom:'<path d="M32 4L21 28" stroke-width="3"/><path d="M32 4L21 28" stroke="$l" stroke-width="1.2"/><path d="M16 27l10 4-3 11c-6 0-11-3-13-8z" fill="$b"/><path d="M14 35l-2 5M18 37l-1 5M22 38v5" stroke-width="1.2"/><path d="M17 30l8 3" stroke="$l" stroke-width="1.4"/>',
 hat:'<rect x="15" y="9" width="18" height="23" rx="1.5" fill="$b"/><path d="M7 34c0-2.4 7-4 17-4s17 1.6 17 4-7 4.5-17 4.5S7 36.4 7 34z" fill="$b"/><rect x="15" y="25" width="18" height="4.5" fill="$l"/><path d="M19 12v9" stroke="$l" stroke-width="1"/>',
 goblet:'<path d="M13 6h22c0 11-5 17-11 17S13 17 13 6z" fill="$b"/><path d="M24 23v13" stroke-width="3"/><path d="M15 42c0-3 4-6 9-6s9 3 9 6z" fill="$b"/><path d="M17 10c0 4 2 7 4 8" stroke="$l" stroke-width="1.6"/><circle cx="24" cy="29" r="2" fill="$l"/>',
 chair:'<path d="M15 6v25h17v-9H15" stroke-width="3"/><path d="M15 6v25h17v-9H15" stroke="$b" stroke-width="1.4"/><path d="M15 12h0M15 6h4" stroke-width="3"/><path d="M15 31l-2 8M32 31l2 8" stroke-width="2.4"/><path d="M6 37c10 5 26 5 36-1" stroke-width="3.6"/><path d="M6 37c10 5 26 5 36-1" stroke="$b" stroke-width="1.8"/><path d="M15 12v10M20 12v10" stroke="$b" stroke-width="1"/>',
 crown:'<path d="M8 34L7 14l9 8 8-13 8 13 9-8-1 20z" fill="$b"/><rect x="8" y="34" width="32" height="6" rx="1" fill="$b"/><circle cx="24" cy="8" r="2.2" fill="$l"/><circle cx="7" cy="13" r="1.8" fill="$l"/><circle cx="41" cy="13" r="1.8" fill="$l"/><circle cx="16" cy="37" r="1.5" fill="$l" stroke="none"/><circle cx="24" cy="37" r="1.5" fill="$l" stroke="none"/><circle cx="32" cy="37" r="1.5" fill="$l" stroke="none"/>',
 tiara:'<path d="M7 33c3-11 10-18 17-20 7 2 14 9 17 20-11-4-23-4-34 0z" fill="$b"/><path d="M24 13v-5" stroke-width="1.6"/><circle cx="24" cy="7" r="2" fill="$l"/><circle cx="24" cy="21" r="3" fill="$l"/><circle cx="16" cy="25" r="1.8" fill="$l"/><circle cx="32" cy="25" r="1.8" fill="$l"/><path d="M5 36c12-4 26-4 38 0" stroke-width="2.2"/>',
 sceptre:'<path d="M24 16v28" stroke-width="3.6"/><path d="M24 16v28" stroke="$b" stroke-width="1.8"/><circle cx="24" cy="10" r="6" fill="$b"/><path d="M18 18h12" stroke-width="2.6"/><path d="M24 4v-2M18.5 7.5l-1.5-1.5M29.5 7.5l1.5-1.5" stroke-width="1.4"/><circle cx="22" cy="8.5" r="1.6" fill="$l" stroke="none"/>',
 mug:'<path d="M11 11h22v26a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4z" fill="$l"/><path d="M33 16h3a5 5 0 0 1 0 12h-3" stroke-width="2.6"/><ellipse cx="22" cy="25" rx="6" ry="7.4" fill="$b"/><path d="M19 23.6c1.6 1 4.4 1 6 0" stroke="$l" stroke-width="1.1"/><path d="M11 15h22" stroke="$b" stroke-width="1.6"/>',
 orb:'<path d="M24 14V5M20 8.5h8" stroke-width="2.6"/><circle cx="24" cy="28" r="14" fill="$b"/><path d="M10 28h28M24 14v28" stroke="$l" stroke-width="1.6"/><path d="M15 21c2-3 5-5 8-5.5" stroke="$l" stroke-width="1.6"/>',
 acorn:'<path d="M14 21c0-6 5-10 10-10s10 4 10 10z" fill="$d"/><path d="M15 21h18c0 10-4 18-9 20-5-2-9-10-9-20z" fill="$b"/><path d="M24 11V6" stroke-width="2"/><path d="M19 26c0 4 1 8 3 10" stroke="$l" stroke-width="1.6"/><path d="M17 17h14" stroke="$l" stroke-width="1" stroke-dasharray="1.5 1.5"/>',
 flower:'<path d="M24 43V25" stroke-width="2.2"/><path d="M24 25c-6-2-10-7-8-12 5-1 8 4 8 12zM24 25c6-2 10-7 8-12-5-1-8 4-8 12zM24 25c-5 3-11 3-13 0 3-4 9-3 13 0zM24 25c5 3 11 3 13 0-3-4-9-3-13 0z" fill="$b"/><circle cx="24" cy="24" r="2.8" fill="$l"/><path d="M24 36c-5 0-8-2-9-6 4-1 8 1 9 6z" fill="$l"/>',
 fossil:'<circle cx="24" cy="24" r="17" fill="$b"/><path d="M24 24a2.5 2.5 0 0 1 2.5-2.5 5 5 0 0 1 5 5 7.5 7.5 0 0 1-7.5 7.5 10 10 0 0 1-10-10 12.5 12.5 0 0 1 12.5-12.5A15 15 0 0 1 41 26" stroke="$l" stroke-width="1.8"/><path d="M12 15l3 2M9 24h3.5M12 33l3-2M24 40v-3.5" stroke="$l" stroke-width="1.2"/>',
 shell:'<path d="M24 40L7 21c0-8 7-14 17-14s17 6 17 14z" fill="$l"/><path d="M24 40L12 15M24 40l-5-31M24 40V7M24 40l5-31M24 40l12-25" stroke="$b" stroke-width="1.6"/><path d="M18 40h12l-2 4h-8z" fill="$b"/>',
 animal:'<path d="M9 33c0-8 6-14 15-14 4 0 6-2 8-5 1-2 4-3 6-1l3 3-3 2c1 4 0 9-3 12-2 3-2 6-2 6H11z" fill="$b"/><circle cx="35.5" cy="15.5" r="1.4" fill="$l" stroke="none"/><path d="M16 36v5M30 36v5" stroke-width="2.4"/><path d="M9 33c-3 0-5-2-5-5" stroke-width="2"/><rect x="7" y="40" width="30" height="4" rx="1" fill="$l"/><path d="M17 25c3-1 7-1 10 1" stroke="$l" stroke-width="1.4"/>',
 globe:'<circle cx="24" cy="21" r="15" fill="$b"/><path d="M14 13c4 2 4 6 1 8s1 6 5 6 3 5 6 6M30 9c-2 3 0 5 3 5s4 4 2 7" stroke="$l" stroke-width="2"/><path d="M38 9a19 19 0 0 1-8 29" stroke-width="1.8"/><path d="M24 36v5M16 43h16" stroke-width="2.4"/>',
 glove:'<path d="M15 43V25l-4-6c-2-3 1-6 4-3l3 4V9c0-2.6 4-2.6 4 0v11V6.5c0-2.6 4-2.6 4 0V20V8.5c0-2.6 4-2.6 4 0V21V12c0-2.6 4-2.6 4 0v16c0 7-3 11-5 15z" fill="$b"/><path d="M15 37h17" stroke="$l" stroke-width="2"/>',
 lever:'<rect x="9" y="30" width="30" height="12" rx="2" fill="$b"/><path d="M24 31L33 7" stroke-width="3"/><path d="M24 31L33 7" stroke="$l" stroke-width="1.2"/><circle cx="33.5" cy="6.5" r="3.6" fill="$l"/><circle cx="16" cy="36" r="2" fill="$l" stroke="none"/><circle cx="32" cy="36" r="2" fill="$l" stroke="none"/><path d="M4 11c3-3 6-3 8 0M6 17c2-2 4-2 6 0" stroke="$b" stroke-width="1.6"/>',
 teapot:'<path d="M12 23c0-6 5-9 12-9s12 3 12 9v8c0 6-5 9-12 9s-12-3-12-9z" fill="$b"/><path d="M36 25c4 0 6-4 7-8" stroke-width="2.6"/><path d="M12 25c-5 0-6 5-3 9" stroke-width="2.6"/><path d="M19 14c0-3 2-5 5-5s5 2 5 5" fill="$l"/><circle cx="24" cy="8" r="1.6" fill="$d"/><path d="M16 26c1-3 3-5 6-5" stroke="$l" stroke-width="1.6"/>',
 sock:'<path d="M17 5h13v18c0 3 1 5 3 7l4 4c3 3 1 9-4 9-2 0-4-1-6-3l-8-8c-2-2-2-4-2-6z" fill="$b"/><path d="M17 11h13M17 15h13" stroke="$l" stroke-width="2"/><path d="M28 34l5 5" stroke="$l" stroke-width="1.6"/>',
 candle:'<path d="M24 4c3.5 4 3.5 7.5 0 10.5-3.5-3-3.5-6.5 0-10.5z" fill="$b"/><path d="M24 14.5v2"/><rect x="18" y="16.5" width="12" height="21" rx="1" fill="$l"/><path d="M21 20c0 3 0 6 1 8" stroke="$b" stroke-width="1.2"/><path d="M11 38h26l-3 5H14z" fill="$b"/>',
 thimble:'<path d="M15 39V21a9 9 0 0 1 18 0v18z" fill="$b"/><rect x="13" y="37" width="22" height="5" rx="2" fill="$b"/><g fill="$l" stroke="none">'+[[20,18],[24,16.5],[28,18],[18,23],[22,22],[26,22],[30,23],[18,28],[22,27],[26,27],[30,28],[20,32],[24,32],[28,32]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".95"/>`).join('')+'</g>',
 plate:'<ellipse cx="24" cy="25" rx="19" ry="15" fill="$l"/><ellipse cx="24" cy="25" rx="12" ry="9" stroke="$b" stroke-width="2.6"/><path d="M18 25c2-4 5-5 8-3 2 1 4 0 5-2M20 29c2 1 5 1 8-1" stroke="$b" stroke-width="1.4"/><circle cx="17" cy="15" r="1.4" fill="$b" stroke="none"/><circle cx="31" cy="15" r="1.4" fill="$b" stroke="none"/><circle cx="24" cy="38" r="1.4" fill="$b" stroke="none"/>',
 poster:'<rect x="10" y="5" width="28" height="38" fill="$l"/><circle cx="29" cy="15" r="5" fill="$b" stroke="none"/><path d="M10.6 32l8-8 6 5 5-4 8 6v4.4H10.6z" fill="$b" stroke="none"/><path d="M14 9h9" stroke="$b" stroke-width="2"/><path d="M15 38h18" stroke-width="1.4"/>',
 quill:'<path d="M39 4C27 7 19 17 17 31l3 1C29 29 37 19 39 4z" fill="$l"/><path d="M36 8C29 13 24 20 20 30" stroke="$b" stroke-width="2"/><path d="M13 37l7-8" stroke-width="2"/><path d="M6 38h12l-1 6H7z" fill="$b"/><path d="M8 38c0-2 1-3 2-3h4c1 0 2 1 2 3" stroke-width="1.2"/>'
};
function colShade(hex,k){const v=parseInt(String(hex).slice(1),16);if(isNaN(v))return hex;let r=v>>16&255,g=v>>8&255,b=v&255;const t=k<0?0:255,a=Math.abs(k);r=Math.round(r+(t-r)*a);g=Math.round(g+(t-g)*a);b=Math.round(b+(t-b)*a);return '#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1);}
const colGlyphMemo=new Map();
function colGlyph(a,sil,size){
  const key=a.id+(sil?':s':'');let inner=colGlyphMemo.get(key);
  if(!inner){const src=COL_G[a.g]||COL_G.coin;inner=sil?src.replace(/\$[bdl]/g,'currentColor').replace(/stroke="#fff"/g,'stroke="currentColor"'):src.replace(/\$b/g,a.c).replace(/\$d/g,colShade(a.c,-0.55)).replace(/\$l/g,colShade(a.c,0.62));colGlyphMemo.set(key,inner);}
  return `<svg class="col-g${sil?' sil':''}" viewBox="0 0 48 48" width="${size||64}" height="${size||64}" aria-hidden="true" focusable="false"><g fill="none" stroke="${sil?'currentColor':colShade(a.c,-0.55)}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
}

/* ───────── How to play: what changed, and when each topic was last written (1 January 2027; docs/help.md) ─────────
   HELP_NEW: what a player would want to know of, the newest first: {d: the day it went live, t: what, x: one or two
   sentences, k: the page of the guide that explains it}. Add a line with a change players will notice. Nothing that is
   not open to everyone yet.
   HELP_DATES: when a topic's text last changed, by its key. Written by `node tools/help-dates.mjs` from the history of
   the parts; run it when the guide's texts change. A topic it lacks shows no date. */
/*@lazy help*/
const HELP_NEW=[
  {d:'2027-01-02',t:'Every hex says how good it is',x:'Select any hex of your land, also near a city or under one, to see how its land ranks among all you hold. Your three best places are listed beside the map.',k:'cities'},
  {d:'2027-01-02',t:'Demolish on the Moon',x:'A building on the Moon can be demolished, at once. Up to a quarter of its price comes back in the first 48 hours, less by the hour, and nothing after that.',k:'space'},
  {d:'2027-01-02',t:'Edicts without pictures',x:'The drawings on your edicts can be turned off, under Your layout in Settings › Display.',k:'issues'},
  {d:'2027-01-01',t:'Edicts that leave a keepsake',x:'A hundred edicts now also bring a small design for Customise, a different one for each answer: an epithet, a decree stamp, a banner pattern or a marker over your capital.',k:'issues'},
  {d:'2027-01-01',t:'How to play has a page for everything',x:'A search that understands questions, every technology in the research tree, every building, and checks that say why something will not work.',k:'start'},
  {d:'2027-01-01',t:'The Card Studio in Customise',x:'The Studio for the backs of your Par Pari cards now has its own card among the other Studios.',k:'studios'},
  {d:'2027-01-01',t:'Ten new ranks at the top',x:'Above The Ledger Itself, up to 78,000 prestige, with new achievements to get there and a mark in the chat that shines.',k:'achievements'},
  {d:'2027-01-01',t:'Edicts that add a gate',x:'Ten random edicts can give one of your Airports a gate or two more.',k:'airroutes'},
  {d:'2027-01-01',t:'Air routes in four tabs',x:'Your flights by city, what each route really brings in, and fares for every destination in one place.',k:'airroutes'},
  {d:'2027-01-01',t:'The Passport Studio',x:'A second book of twenty pages, fifteen designs, a new photograph and 400 stamps to place where you like.',k:'passport'},
  {d:'2027-01-01',t:'Numbers and units your way',x:'Choose how amounts, dates, times and measures are written, under Settings.',k:'numbers'},
  {d:'2026-12-31',t:'Computer nations can fall',x:'In a war of conquest a computer nation’s capital can be besieged and stormed. The others may condemn it.',k:'war-sieges'},
  {d:'2026-12-31',t:'Tiers III and IV for more buildings',x:'Production and Society buildings with a tier II now climb further, for materials and gold bars.',k:'city-upgrades'},
  {d:'2026-12-31',t:'The Materials Laboratory',x:'Turns spare materials and gold into Research Credits every day, for as long as you can pay its running costs.',k:'b-matlab'},
  {d:'2026-12-31',t:'224 air routes, and 36 that earn',x:'A nation may keep far more routes than twelve. Its 36 best arrivals a day pay, and flights burn half as much oil again.',k:'airroutes'},
  {d:'2026-12-31',t:'The Script Studio redrawn',x:'A finer pen, no two letters alike, and your script on maps, towns, airline, letters and more.',k:'studios'},
  {d:'2026-12-31',t:'The Games are settled by the server',x:'Results are the same for everyone at once, allies can host together, and there are personal bests and an Underdog medal.',k:'games'},
  {d:'2026-12-31',t:'Portraits, round two',x:'A new editor, 64 pieces more, and seven rings to earn.',k:'portraits'},
  {d:'2026-12-30',t:'The World Gateway and the Great Map',x:'Nations of different regions can trade, fly and send aid to each other, and a map shows all the regions at once.',k:'gateway'},
  {d:'2026-12-30',t:'The Great Renovation',x:'The ninth work your region builds together: the Great Statue, restored.',k:'renovation'},
  {d:'2026-12-30',t:'The Mountain of Faces',x:'The eighth work: the leaders of the five nations that gave the most, carved in a mountain.',k:'mountain'},
  {d:'2026-12-29',t:'Quicker roads for gold towns',x:'Long roads take less time, a cart can be hurried, and the town says when the next gold arrives.',k:'goldtown'}
];
const HELP_DATES={access:'2026-12-13','account-types':'2027-01-01',achievements:'2026-12-19',airroutes:'2027-01-01',airskies:'2026-12-29',alli:'2027-01-01',assembly:'2027-01-01',banknotes:'2026-12-22',belt:'2026-12-28',board:'2026-12-26',borders:'2026-12-26',bureau:'2026-12-16',captured:'2026-12-31',chat:'2026-12-26',cities:'2027-01-02',codebreaker:'2026-12-31','construction-queue':'2026-12-24',deepsea:'2026-12-13',delegate:'2026-12-13',dormant:'2026-12-30',embassies:'2026-12-23',enterprises:'2026-12-18',events:'2026-12-19',fading:'2026-12-31',games:'2026-12-31',gateway:'2026-12-30',goldtown:'2026-12-29',greatmap:'2026-12-30',inspect:'2027-01-02',issues:'2027-01-01','jv-net':'2026-12-18','jv-trunk':'2026-12-29',land:'2027-01-01',landdeals:'2026-12-27',landing:'2027-01-01','map-development':'2027-01-01',maproom:'2026-12-14',mentors:'2027-01-01',mountain:'2026-12-30',museum:'2026-12-19','nation-market':'2026-12-26',newsmap:'2026-12-16',npc:'2026-12-31',numbers:'2026-12-31',parpari:'2026-12-29',passport:'2027-01-01',people:'2026-12-31','pick-many':'2026-12-24',portraits:'2026-12-31',provinces:'2026-12-27',renovation:'2026-12-30',reputation:'2026-12-24',research:'2026-12-28',settings:'2026-12-19',shop:'2026-12-26',space:'2027-01-01',start:'2026-12-31',studios:'2027-01-01',supply:'2026-12-26',track:'2027-01-01',trade:'2026-12-29',tut:'2026-12-22',ventures:'2026-12-28',war:'2027-01-01',warehouses:'2027-01-01',works:'2026-12-13'};
/*@lazy-end*/

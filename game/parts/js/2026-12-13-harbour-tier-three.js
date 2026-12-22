/* ───────── the Harbour's tier III (13 December 2026) ─────────
   A Grand Port with all five of its tier II blocks (gold II), whichever of its three lines, can be retooled once more,
   to tier III, in one of two lines chosen for good: the Admiralty (sea power: the landing parties, 1060) or the
   Abyssal Yard (deep-sea salvage, 0330, and the trench). The retool costs 1,000 goods, 2,500 food, 500 timber and
   500 oil as they stand (fix: no material surcharge; the cabinet's discount still applies) and 5 gold bars, and takes
   32 hours (36 until 22 December 2026); then five blocks, grey III to gold III, priced in UP_PRICE, twice as long, and 4, 8, 15,
   25 and 38 gold bars (ugg): 95 bars for the whole climb. Gold is never discounted, never waits in the construction
   queue, and comes back whole when a retool or a block is stopped (0730, 0710, 0720). A tier III Harbour counts as
   gold and as a Grand Port wherever those count (any tier past I does). Each line makes food +8 and goods +8 a day,
   doubling by gold III. The owner's picks: lines 11 and 13 of harbour-tier3-ideas.md, and gold reading 3. */
Object.assign(BTIER.harbour,{3:{n:'Sovereign Port',cost:{goods:1000,food:2500,timber:500,oil:500},fix:1,gold:5,h:32,ug:3,uh:2,ugg:[4,8,15,25,38],lines:{
  admiralty:{n:'Admiralty',s:`food +8 and goods +8 a day, doubling by gold III; landing parties that sail past the ${LND_RULES.max}-hex limit, land bigger and sooner, a navy of its own and stronger beaches nearby`,
    d:`Food +8 and goods +8 a day. Its landing parties sail ${LND_RULES.adm.cap} hexes past the ${LND_RULES.max}-hex limit for each block; its hostile landings reach ${LND_RULES.adm.h} hexes further a block and take ${LND_RULES.adm.hHex} hexes, its peaceful ones ${LND_RULES.adm.beach}, and every voyage from it is ${Math.round((1-LND_RULES.adm.fast)*100)}% quicker. It counts as a navy for all your Harbours. Hostile landings within ${LND_RULES.adm.near} hexes of the city meet defenders ${Math.round((LND_RULES.adm.def-1)*100)}% the stronger, and a Shore Battery here covers ${LND_RULES.adm.bat} hexes. Its salvage ship hauls ×2.`,
    res:{food:[0,8],goods:[0,8]}},
  abyssal:{n:'Abyssal Yard',s:'food +8 and goods +8 a day, doubling by gold III, and three salvage ships that haul ×3 rising to ×3.5, sail further, see deep finds an hour early and alone reach the trench',
    d:`Food +8 and goods +8 a day. Its salvage ships haul ×3, rising to ×3.5 at gold III, sail as far as a gold Salvage Port’s and ${DS_BLOCK_R} hexes more for each block, and three can be at sea at once; its lookouts see deep-sea finds an hour before they appear, and only its ships reach the trench, ${DS_TR[0]} to ${DS_TR[1]} hexes from land, where gold bars lie on the sea floor.`,
    res:{food:[0,8],goods:[0,8]}}}}});

/* ── the Museum: Treasures of the Trench, from trench hauls only (dsHeard picks them; no land credits) ── */
UNLOCKS['t-trench']={k:'title',n:'the Trench Diver',src:'set'};
const DS_TR_CURIOS=['tt-lantern','tt-ingot','tt-astrolabe','tt-shell','tt-tooth','tt-crown'];
{const s={id:'trench',n:'Treasures of the Trench',d:'Curios from the floor of the trench, deeper than the abyss, where only an Abyssal Yard’s ships go.',u:['t-trench'],fx:{culture:1,sci:1},items:[
  ['tt-lantern','A Lantern Fish in a Jar','lamp','#3E8C8C','c','It lights the gallery at night. The night guard has named it and will hear nothing against it.','A chance at a haul from the trench.',tdHas('tt-lantern')],
  ['tt-ingot','A Bar of Fleet Silver','ingot','#B8B8C0','c','Stamped with the arms of the treasure fleet and the weight, which was wrong even then.','A chance at a haul from the trench.',tdHas('tt-ingot')],
  ['tt-astrolabe','The Admiral’s Astrolabe','compass','#C9A227','u','The admiral who owned it steered by it into a hurricane. It still points the way, though perhaps not the way you want.','A chance at a haul from the trench.',tdHas('tt-astrolabe')],
  ['tt-shell','The Glowing Crab’s Shell','shell','#E07A3E','r','Shed by a crab from the black smokers. It glows faintly orange, and warmly, and nobody can say why.','A chance at a haul from the trench.',tdHas('tt-shell')],
  ['tt-tooth','A Leviathan’s Tooth','fossil','#D9D2C0','r','The length of a rowing boat. The Museum keeps it behind a rope, and the rope behind a sign, and the sign behind another rope.','A chance at a haul from the trench.',tdHas('tt-tooth')],
  ['tt-crown','The Drowned Admiral’s Crown','crown','#D4A52A','l','The admiral crowned himself the night before the hurricane. It suits the Museum better.','A chance at a haul from the trench.',tdHas('tt-crown')]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,nm,g,c,r,l,h,q])=>{const a={id,set:s.id,n:nm,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}

/* ── How to play: tier III in the cities' help, as tier II is ── */
tierHelp=(f=>function(){const h=f.apply(this,arguments);try{const T=bTier('harbour',3);if(!h||!T)return h;const L=Object.values(T.lines);
  return h+` A Grand Port at gold II can be retooled once more, to tier III, the ${T.n}, for ${costText(T.cost)}, ${T.gold} gold bars and ${T.h} hours’ work, in one of two lines: ${L.map(x=>`${tierA(x.n)} (${x.s})`).join(' or ')}. Its five upgrades then start again, each dearer than at the tier before and taking twice as long, with gold bars on the price too (${T.ugg.join(', ')}); gold never waits in the construction queue, and a retool or upgrade stopped gives every bar back.`;}catch(e){return h;}})(tierHelp);

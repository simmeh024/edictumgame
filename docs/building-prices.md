# Building prices, 22 and 26 December 2026

The owner went through every build, upgrade and retool price in a workbook and typed the new ones. The figures in this
page are what the game shows, so food, timber and oil have their 20% (`bMaterialCost`) in them. A nation's cabinet,
provinces and research still change what it pays.

## Two kinds of upgrade price

- **By the rule.** Most buildings' five steps follow from the building's own price: 0.48, 0.72, 1.08, 1.56 and 2.16
  times it (`CX_UG`), 30% of the timber asked in iron (`ugIron`), and twice as much at tier II. Change the building's
  price and its steps follow.
- **A price of their own.** Farm Estates, Sawmill, Factory, Harbour, Forester's Lodge, Stoneworkers' Guild, Railway
  Station and Granary, and since 26 December Iron Mine, Lighthouse, Map Room, Diplomata, Aqueduct, Naval Dockyard and
  Military Hospital, have every step priced by hand in `UP_PRICE`
  (`game/parts/js/2026-12-22-upgrade-prices.js`), at each tier they can reach. Their steps no longer follow the
  building's price. A new tier for one of them needs its own five steps there; `test/upgrade-prices.test.mjs` fails
  until it has them.

Hours follow the building's hours in both cases, and gold bars stay on the tier (`ugg`).

The Materials Laboratory is the only building with gold on its own price (`gold` and `ugg` in `BUILDINGS`, read by `bGold`
and `cxUpGoldList`): [materials-centre.md](materials-centre.md). Gold never waits in the construction queue, so it is
built only while its city builds nothing else.

`cxUpQuote` (what a nation pays) and `cxUpList` (the most a kept price may be, for refunds) both read `UP_PRICE`.

## What else changed

- **Build prices:** Farm Estates, Sawmill, Iron Mine, Oil Wells, Vertical Farms, Cannery, Diplomata, Arsenal, Naval
  Dockyard, Military Hospital and General Staff. The steps of the last nine followed then. The Iron Mine takes 2 hours
  instead of 4 and Vertical Farms 8 instead of 12, in `BUILDINGS` and in the server's `BQ_B`.
- **Retools:** Model Farms, Grand Bazaar, General Hospital, New Town, Theatre District, Royal Chart House, Exchequer,
  the four Wealth buildings' tiers, High Command and Imperial Atlas Office. The Sovereign Port only takes less time.
- **The Moon:** Habitat Dome, Ice Mine, Oxygen Plant, Hydroponic Farm and Solar Array.

## The second workbook, 26 December 2026

Mostly food for upgrades that took none, so food keeps its worth in a large nation.

- **Steps:** Farm Estates II (gold), Sawmill I and II, Iron Mine I (grey takes no iron), Forester's Lodge I and II and
  Aqueduct I, step by step. For the Lighthouse, Railway Station (goods), Map Room, Diplomata (timber and oil), Naval
  Dockyard and Military Hospital the owner typed a total for the five steps. A resource the steps already took is shared
  out as it was before; a new one as a building's price is over its steps (8, 12, 18, 26 and 36%). Every total adds up.
- **Forester's Lodge II** takes 90, 120, 200, 300 and 600 food (the sheet said 900, 120 and 2,000; the owner chose this).
- **Harbour to Grand Port:** 174 oil more (typed as 175, see Rounding).
- **Warehouse:** its last three upgrades take 200, 300 and 400 food as well (`WH_FOOD`), before the surcharge for size.
- **Market Hall economy levels:** 30, 60, 90, 120, 250, 300, 400, 450, 600 and 800 food for the first ten (`EL_FOOD`).
  There is no last level: each one after the tenth takes 1.3 times the food of the one before, like their other prices.
- **Railways:** relaying a road takes 5 food, 6 timber, 12 iron and 5 oil a hex (`MP_RAIL_UP`). A new railway takes that and
  2 goods (`MP_TYPES.rail`), so relaying stays the cheaper way.
- **Cyber Defence:** level 1, 2 and 3 take 50, 100 and 150 food, 20, 40 and 60 iron, 13, 27 and 40 oil, and 25, 50 and 75
  goods as before (`CX_PROTECTION`, times the level).
- **Gold towns:** Camp to Town also takes 167 food and 83 iron, Town to Boomtown 333 food and 167 iron (`GT_UP`).
- **Sea tunnel ventures:** each member's part takes 700 food more at level II and 1,500 at level III (`JV_RULES.lv.add` in the
  game, `JV_LV_ADD` on the server). A part paid before this gives back no food (`jvPartBack`; `fd` marks a part that paid it).

## 31 December 2026: twice as dear from 50 million people

The owner: "make upgrading buildings twice as expensive, only the buildings unlocked from 50m pop". The five steps of
every building that unlocks at 50 million people or later cost twice the rule's price, at tier I and tier II. Today:
Hall of Keys (50M); Power Station, Tunnelling Works, Customs House, Counting House, Assay Office and Savings Bank (75M);
Materials Laboratory (100M, all three tiers);
Vertical Farms (500M); Fusion Plant (1.5 billion); Hyperloop Terminal (5 billion). The Stock Exchange (50M) has no steps:
its economy levels cost twice as much.

- It goes by the population the building unlocks at (`UP_DEAR_AT` and `UP_DEAR` in
  `game/parts/js/2026-12-22-upgrade-prices.js`), so a later building at 50M or more joins by itself. One that gets
  prices of its own in `UP_PRICE` is asked those, not twice those.
- Build prices, retools, hours and what an upgrade gives stay as they were. So do all buildings that unlock earlier.
- An upgrade or level already under way keeps what was paid for it.

## Stores

A nation with no Warehouse holds 400 of each resource. These now ask for more than that: the 500-food retools, the
last Harbour II step (500 food), the last Forester's Lodge II step (600 food), the last Vertical Farms step (443 iron),
High Command (1,000 food, and its last two steps), the Imperial Atlas Office (2,500 food) and the Sovereign Port's steps.
Since 26 December also: the last Sawmill II step (700 food), the last Forester's Lodge I step (600), the last Map Room II
step (432), the last three Map Room III steps (486, 702 and 972), Market Hall levels from the eighth (450 and up) and a
member's part of a sea tunnel at level II and III.
Since 31 December also: the last Hall of Keys II step (438 timber, 502 iron and 520 goods), the last three Vertical Farms
steps, the Fusion Plant's and the Hyperloop Terminal's from the second, and the Stock Exchange's levels from the fifth.

## How to play

The tiers' paragraph used to give the retool prices without the 20%. It now reads `bTierList`, the price the game asks.

## Rounding

A price in food, timber or oil is a whole number times 1.2, rounded up, so not every number can be reached. The Sawmill's
food and the Vertical Farms' oil were typed as 25 and are 24, and the Grand Port's oil was typed as 175 and is 174. `UP_PRICE` has no such limit: its numbers are used as typed.

## Work under way

An upgrade or retool that has started keeps what was paid for it. If it is stopped, the refund is at most the new list
price, which only matters where a price went down, such as the goods of some Farm Estates steps.

## 28 December 2026: the Airport

100 iron, 60 oil and 80 goods instead of 50, 30 and 30, and its steps by the rule. Why: `docs/building-limits.md`.

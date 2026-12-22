# Building prices, 22 December 2026

The owner went through every build, upgrade and retool price in a workbook and typed the new ones. The figures in this
page are what the game shows, so food, timber and oil have their 20% (`bMaterialCost`) in them. A nation's cabinet,
provinces and research still change what it pays.

## Two kinds of upgrade price

- **By the rule.** Most buildings' five steps follow from the building's own price: 0.48, 0.72, 1.08, 1.56 and 2.16
  times it (`CX_UG`), 30% of the timber asked in iron (`ugIron`), and twice as much at tier II. Change the building's
  price and its steps follow.
- **A price of their own.** Farm Estates, Sawmill, Factory, Harbour, Forester's Lodge, Stoneworkers' Guild, Railway
  Station and Granary have every step priced by hand in `UP_PRICE`
  (`game/parts/js/2026-12-22-upgrade-prices.js`), at each tier they can reach. Their steps no longer follow the
  building's price. A new tier for one of them needs its own five steps there; `test/upgrade-prices.test.mjs` fails
  until it has them.

Hours follow the building's hours in both cases, and gold bars stay on the tier (`ugg`).

`cxUpQuote` (what a nation pays) and `cxUpList` (the most a kept price may be, for refunds) both read `UP_PRICE`.

## What else changed

- **Build prices:** Farm Estates, Sawmill, Iron Mine, Oil Wells, Vertical Farms, Cannery, Diplomata, Arsenal, Naval
  Dockyard, Military Hospital and General Staff. The steps of the last nine follow. The Iron Mine takes 2 hours
  instead of 4 and Vertical Farms 8 instead of 12, in `BUILDINGS` and in the server's `BQ_B`.
- **Retools:** Model Farms, Grand Bazaar, General Hospital, New Town, Theatre District, Royal Chart House, Exchequer,
  the four Wealth buildings' tiers, High Command and Imperial Atlas Office. The Sovereign Port only takes less time.
- **The Moon:** Habitat Dome, Ice Mine, Oxygen Plant, Hydroponic Farm and Solar Array.

## Stores

A nation with no Warehouse holds 400 of each resource. These now ask for more than that: the 500-food retools, the
last Harbour II step (500 food), the last Forester's Lodge II step (600 food), the last Vertical Farms step (443 iron),
High Command (1,000 food, and its last two steps), the Imperial Atlas Office (2,500 food) and the Sovereign Port's steps.

## How to play

The tiers' paragraph used to give the retool prices without the 20%. It now reads `bTierList`, the price the game asks.

## Rounding

A price in food, timber or oil is a whole number times 1.2, rounded up, so not every number can be reached. The Sawmill's
food and the Vertical Farms' oil were typed as 25 and are 24. `UP_PRICE` has no such limit: its numbers are used as typed.

## Work under way

An upgrade or retool that has started keeps what was paid for it. If it is stopped, the refund is at most the new list
price, which only matters where a price went down, such as the goods of some Farm Estates steps.

# The economy sheet

Written by `node tools/ca-economy.mjs`; do not edit by hand (#786, idea 490). Run it again after a change to a price in
`functions/ca-config.json` or to the economy, and with `--from <export.json>` after a new admin export (Statistics >
Export everything) for fresh figures. CI fails when this file is not current.

**Figures:** the admin export of 2026-12-14: 400 nations, 208 of them played in the last 14 days. Only
counts, medians and means are kept (`docs/ca-economy-figures.json`), never a nation's name or own numbers, and a size
with fewer than 5 nations playing is left out.

**The model.** A typical nation of each size is the median playing nation's people, land and cities, with the mean
number of each building and its mean upgrades. What it banks a day follows the game's own sums, with the numbers read
from the game's source: what its land grows (each region's average hex, from the region maps), the goods its natural
size makes, its buildings working the land of a full city district, and the cities' own income, less what its people
and buildings use; never less than the state's share; food less what spoils without a Granary; goods plus the
population's share.

**Left out**, so real nations differ: research, edicts and policies, trade deals, building tiers, fishing grounds,
wars and colonies. Warehouses count at level 0 (the export does not show their levels), so the stockpile room is the
least it can be.

## 1. Five typical nations

| Size | People | Playing nations | Land (hexes) | Cities | Natural size (hexes) | Stockpile room |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Young** (10–25M) | 16.9M | 21 | 560 | 9 | 26 | 992 |
| **Growing** (25–50M) | 32.7M | 12 | 681 | 14 | 35 | 1,500 |
| **Established** (50–100M) | 68.3M | 27 | 1,177 | 18 | 49 | 1,824 |
| **Large** (100–250M) | 132.5M | 12 | 1,833 | 21 | 67 | 2,568 |
| **Leading** (250M and more) | 370.9M | 11 | 2,114 | 36 | 109 | 4,328 |

The sizes follow the military bases a nation may hold (1b-03): one from 10M people, two from 25M, three from 50M
and four from 100M. Below 10M the military card is locked (idea 491).

## 2. What each banks a day

| Size | Food | Timber | Iron | Oil | Goods |
| --- | ---: | ---: | ---: | ---: | ---: |
| **Young** | 375.1 | 461.2 | 296.2 | 100 | 54 |
| **Growing** | 437.6 | 658.6 | 398.4 | 115.5 | 102 |
| **Established** | 712.7 | 917.9 | 578.1 | 213.3 | 168.3 |
| **Large** | 1,091 | 1,478 | 905.1 | 366.5 | 360.2 |
| **Leading** | 1,499 | 2,107 | 1,128 | 481.1 | 687.2 |

## 3. The prices

From `functions/ca-config.json`, per unit; a production line builds 10 units (`order.batch`) in one batch's time.

### Tanks

| Tier | Iron | Oil | Goods | Gold bars | A batch of 10 | Minutes a batch |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| I | 6 | 2 | 1.5 | — | 60 iron, 20 oil, 15 goods | 15 |
| II | 45 | 15 | 12 | — | 450 iron, 150 oil, 120 goods | 30 |
| III | 210 | 70 | 56 | 0.7 | 2,100 iron, 700 oil, 560 goods, 7 gold | 45 |

### Small arms

| Tier | Iron | Oil | Goods | Gold bars | A batch of 10 | Minutes a batch |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| I | 2.5 | 0 | 1 | — | 25 iron, 10 goods | 10 |
| II | 18 | 0 | 7.5 | — | 180 iron, 75 goods | 20 |
| III | 87.5 | 7 | 35 | 0.35 | 875 iron, 70 oil, 350 goods, 3.5 gold | 30 |

## 4. A batch in hours of income

How many hours of what each size banks a day one batch costs: its slowest material (gold apart: section 6). ✗ room:
one of its materials is more than the size's stockpile room, so it cannot be paid at once.

### Tanks

| Tier | Young | Growing | Established | Large | Leading |
| --- | ---: | ---: | ---: | ---: | ---: |
| I | 6.7 h goods | 4.2 h oil | 2.5 h iron | 1.6 h iron | 1.3 h iron |
| II | 53.3 h goods | 31.2 h oil | 18.7 h iron | 11.9 h iron | 9.6 h iron |
| III | 248.9 h goods ✗ room | 145.5 h oil ✗ room | 87.2 h iron ✗ room | 55.7 h iron | 44.7 h iron |

### Small arms

| Tier | Young | Growing | Established | Large | Leading |
| --- | ---: | ---: | ---: | ---: | ---: |
| I | 4.4 h goods | 2.4 h goods | 1.4 h goods | 40 min goods | 32 min iron |
| II | 33.3 h goods | 17.6 h goods | 10.7 h goods | 5 h goods | 3.8 h iron |
| III | 155.6 h goods | 82.4 h goods | 49.9 h goods | 23.3 h goods | 18.6 h iron |

## 5. The reasoning, and its checks

The first prices started from idea 84's table (12 iron, 4 oil and 3 goods for a tier I tank, 2.5 times that at tier
II and twice again at tier III, gold from tier III), with small arms at about a third of a tank in materials and no oil
until tier III. On 15 December 2026 the owner multiplied every price by tier: tier I ×0.5, tier II ×1.5 and tier III
×3.5, so tier I is cheap to start with and tier III is a large nation's weapon. A tank and a small-arms unit of the same
tier have the same base rating (`battle.tier.base`), so the tank's dearer materials are paid back by its counters and
terrain (`battle.counter.*`, `battle.terrain.*`, set by the owner) and by needing fewer soldiers (crews, 1b-08). The
prices are held to these targets:

- ✓ Tanks, tier I: a batch is at most 8 h of a Young nation's income and fits its room: 6.7 h (goods)
- ✓ Small arms, tier I: a batch is at most 8 h of a Young nation's income and fits its room: 4.4 h (goods)
- ✓ Tanks, tier II: a batch is at most 36 h of a Growing nation's income and fits its room: 31.2 h (oil)
- ✓ Small arms, tier II: a batch is at most 36 h of a Growing nation's income and fits its room: 17.6 h (goods)
- ✓ Tanks, tier III: a batch is at most 72 h of a Large nation's income and fits its room: 55.7 h (iron)
- ✓ Small arms, tier III: a batch is at most 72 h of a Large nation's income and fits its room: 23.3 h (goods)
- Tanks: each tier costs (iron, oil and goods together) I to II ×7.58, II to III ×4.67.
- Small arms: each tier costs (iron, oil and goods together) I to II ×7.29, II to III ×5.08.
- A tank costs ×2.71, ×2.82, ×2.59 a small-arms unit's materials at tiers I, II and III.
- What a tier is worth against the one below (idea 84: about 3 times) follows `battle.tier.base`, which the owner sets in the portal and is not in this repository.

## 6. Gold in each region

Each region has 12 gold deposits at any time, each lasting 12 to 30 days. A Gold Mine digs 1 bar a day and one more
for each upgrade (6 at gold), so a region's mines can dig at most 72 bars a day. Gold towns dig too
(0.5, 1, 1.5 a day by their level), but the export does not show them. Demand: tier III buildings, and from now the
tier III prices in section 3.

| Region | Nations | Playing | Gold mines (count × upgrades) | Bars a day now | Playing at 50M+ | Tanks III, a batch a day each (7 bars a batch) | Small arms III, a batch a day each (3.5 bars a batch) |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| cloudspine | 53 | 27 | 3×0 | 3 | 6 | 42 | 21 |
| greywater | 77 | 33 | 1×0 | 1 | 8 | 56 | 28 |
| meridian | 92 | 35 | 2×0 | 2 | 19 | 133 | 66.5 |
| mistral | 37 | 37 | none | 0 | 0 | 0 | 0 |
| saffron | 75 | 40 | 1×1, 1×2 | 5 | 5 | 35 | 17.5 |
| sunkenkingdoms | 66 | 36 | 2×0 | 2 | 12 | 84 | 42 |

In all, today's mines dig about 13 bars a day, and 50 nations of 50M people or more are playing. One tier III batch a day each would take 350 (tanks) or 175 (small arms): gold, not materials, is what limits tier III, as idea 490 expects; its computer trader (a fixed amount of each rare material every week, at a fixed price) is not built yet.

## 7. Founding a military base

From `functions/ca-config.json` (`bases.price.*`, #797): what founding a nation's first, second, third… base costs.
Each is held to about 12 hours of what the size that may first hold that many bases banks a day (1b-03), in its
slowest material, and to that size's stockpile room: half a day of building, the price of a choice that lasts. The
first base of a nation that is playing on Muster Day is free (#807).

| Base | Timber | Iron | Goods | Held to | Hours of its income | Fits its room |
| --- | ---: | ---: | ---: | --- | ---: | --- |
| First | 225 | 145 | 25 | Young | 11.7 h iron | yes |
| Second | 325 | 195 | 50 | Growing | 11.8 h timber | yes |
| Third | 450 | 285 | 80 | Established | 11.8 h iron | yes |
| Fourth | 725 | 450 | 180 | Large | 12 h goods | yes |
| Fifth | 1,050 | 560 | 340 | Leading | 12 h timber | yes |
| Sixth | 1,050 | 560 | 340 | Leading | 12 h timber | yes |

- ✓ The first base: at most 12 h of a Young nation's income and fits its room: 11.7 h (iron)
- ✓ The second base: at most 12 h of a Growing nation's income and fits its room: 11.8 h (timber)
- ✓ The third base: at most 12 h of an Established nation's income and fits its room: 11.8 h (iron)
- ✓ The fourth base: at most 12 h of a Large nation's income and fits its room: 12 h (goods)
- ✓ The fifth base: at most 12 h of a Leading nation's income and fits its room: 12 h (timber)
- ✓ The sixth base: at most 12 h of a Leading nation's income and fits its room: 12 h (timber)

## 8. Raising a military base

From `functions/ca-config.json` (`bases.up.*`, `bases.level.*`, #798): what raising a base from one level to the next costs,
and what each level holds. Each price is held to some hours of what the size likely to raise a base that far banks a
day, in its slowest material, and to that size's stockpile room; the hours are the region's own (a quarter as long in
the Forbidden Reach). Gold bars come from Fort on, as tier III buildings take them, and are left out of the hours: they
are not banked by the day (section 6).

| Level | Divisions | Building slots | Timber | Iron | Goods | Gold bars | Hours | Held to | Hours of its income | Fits its room |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | --- |
| Outpost (founded) | 1 | 5 | — | — | — | — | — | — | — | — |
| Camp | 2 | 6 | 300 | 195 | 35 | 0 | 4 | Young | 15.8 h iron | yes |
| Fort | 3 | 7 | 650 | 395 | 100 | 2 | 8 | Growing | 23.8 h iron | yes |
| Garrison | 4 | 8 | 1,350 | 860 | 250 | 4 | 12 | Established | 35.7 h iron | yes |
| Command Base | 6 | 9 | 2,450 | 1,500 | 600 | 8 | 18 | Large | 40 h goods | yes |

- ✓ Camp: at most 16 h of a Young nation's income and fits its room: 15.8 h (iron)
- ✓ Fort: at most 24 h of a Growing nation's income and fits its room: 23.8 h (iron)
- ✓ Garrison: at most 36 h of an Established nation's income and fits its room: 35.7 h (iron)
- ✓ Command Base: at most 40 h of a Large nation's income and fits its room: 40 h (goods)
- Gold: 14 bars take one base from Outpost to Command Base; today's mines dig about 13 bars a day in all.

## 9. For the owner to review

- [ ] The five sizes and the income model are a fair picture of the game today.
- [ ] The targets in section 5, and the first prices for tanks and small arms, tiers I–III.
- [ ] Gold as the brake on tier III, and when the computer trader of idea 490 should come.
- [ ] The price of founding a military base in section 7, and its target of half a day.
- [ ] Raising a base in section 8: the prices, their targets (16 to 40 h), the gold bars, the hours, and the building slots (an Outpost's 5, one more a level).

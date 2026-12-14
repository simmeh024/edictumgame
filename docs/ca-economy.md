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
| I | 12 | 4 | 3 | — | 120 iron, 40 oil, 30 goods | 15 |
| II | 30 | 10 | 8 | — | 300 iron, 100 oil, 80 goods | 30 |
| III | 60 | 20 | 16 | 0.2 | 600 iron, 200 oil, 160 goods, 2 gold | 45 |

### Small arms

| Tier | Iron | Oil | Goods | Gold bars | A batch of 10 | Minutes a batch |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| I | 5 | 0 | 2 | — | 50 iron, 20 goods | 10 |
| II | 12 | 0 | 5 | — | 120 iron, 50 goods | 20 |
| III | 25 | 2 | 10 | 0.1 | 250 iron, 20 oil, 100 goods, 1 gold | 30 |

## 4. A batch in hours of income

How many hours of what each size banks a day one batch costs: its slowest material (gold apart: section 6). ✗ room:
one of its materials is more than the size's stockpile room, so it cannot be paid at once.

### Tanks

| Tier | Young | Growing | Established | Large | Leading |
| --- | ---: | ---: | ---: | ---: | ---: |
| I | 13.3 h goods | 8.3 h oil | 5 h iron | 3.2 h iron | 2.6 h iron |
| II | 35.6 h goods | 20.8 h oil | 12.5 h iron | 8 h iron | 6.4 h iron |
| III | 71.1 h goods | 41.6 h oil | 24.9 h iron | 15.9 h iron | 12.8 h iron |

### Small arms

| Tier | Young | Growing | Established | Large | Leading |
| --- | ---: | ---: | ---: | ---: | ---: |
| I | 8.9 h goods | 4.7 h goods | 2.9 h goods | 1.3 h goods | 1.1 h iron |
| II | 22.2 h goods | 11.8 h goods | 7.1 h goods | 3.3 h goods | 2.6 h iron |
| III | 44.4 h goods | 23.5 h goods | 14.3 h goods | 6.7 h goods | 5.3 h iron |

## 5. The reasoning, and its checks

The first prices start from idea 84's table (12 iron, 4 oil and 3 goods for a tier I tank, 2.5 times that at tier II
and twice again at tier III, gold from tier III) and idea 482's batches. Small arms cost about a third of a tank in
materials and no oil until tier III: a tank and a small-arms unit of the same tier have the same base rating
(`battle.tier.base`), so the tank's dearer materials are paid back by its counters and terrain (`battle.counter.*`,
`battle.terrain.*`, set by the owner) and by needing fewer soldiers (crews, 1b-08). The prices are held to these
targets:

- ✓ Tanks, tier I: a batch is at most 16 h of a Young nation's income and fits its room: 13.3 h (goods)
- ✓ Small arms, tier I: a batch is at most 16 h of a Young nation's income and fits its room: 8.9 h (goods)
- ✓ Tanks, tier II: a batch is at most 24 h of a Growing nation's income and fits its room: 20.8 h (oil)
- ✓ Small arms, tier II: a batch is at most 24 h of a Growing nation's income and fits its room: 11.8 h (goods)
- ✓ Tanks, tier III: a batch is at most 36 h of an Established nation's income and fits its room: 24.9 h (iron)
- ✓ Small arms, tier III: a batch is at most 36 h of an Established nation's income and fits its room: 14.3 h (goods)
- Tanks: each tier costs (iron, oil and goods together) I to II ×2.53, II to III ×2.
- Small arms: each tier costs (iron, oil and goods together) I to II ×2.43, II to III ×2.18.
- A tank costs ×2.71, ×2.82, ×2.59 a small-arms unit's materials at tiers I, II and III.
- What a tier is worth against the one below (idea 84: about 3 times) follows `battle.tier.base`, which the owner sets in the portal and is not in this repository.

## 6. Gold in each region

Each region has 12 gold deposits at any time, each lasting 12 to 30 days. A Gold Mine digs 1 bar a day and one more
for each upgrade (6 at gold), so a region's mines can dig at most 72 bars a day. Gold towns dig too
(0.5, 1, 1.5 a day by their level), but the export does not show them. Demand: tier III buildings, and from now the
tier III prices in section 3.

| Region | Nations | Playing | Gold mines (count × upgrades) | Bars a day now | Playing at 50M+ | Tanks III, a batch a day each (2 bars a batch) | Small arms III, a batch a day each (1 bar a batch) |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| cloudspine | 53 | 27 | 3×0 | 3 | 6 | 12 | 6 |
| greywater | 77 | 33 | 1×0 | 1 | 8 | 16 | 8 |
| meridian | 92 | 35 | 2×0 | 2 | 19 | 38 | 19 |
| mistral | 37 | 37 | none | 0 | 0 | 0 | 0 |
| saffron | 75 | 40 | 1×1, 1×2 | 5 | 5 | 10 | 5 |
| sunkenkingdoms | 66 | 36 | 2×0 | 2 | 12 | 24 | 12 |

In all, today's mines dig about 13 bars a day, and 50 nations of 50M people or more are playing. One tier III batch a day each would take 100 (tanks) or 50 (small arms): gold, not materials, is what limits tier III, as idea 490 expects; its computer trader (a fixed amount of each rare material every week, at a fixed price) is not built yet.

## 7. For the owner to review

- [ ] The five sizes and the income model are a fair picture of the game today.
- [ ] The targets in section 5, and the first prices for tanks and small arms, tiers I–III.
- [ ] Gold as the brake on tier III, and when the computer trader of idea 490 should come.

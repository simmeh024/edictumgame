# City titles: Village to World City

Added 11 December 2026. The owner asked for more city statuses "like small town", then: "A, all 5 also update the
filter sort to be able to sort on village size, also give each city a border color, white for village, grey for small
town, green for city, blue for megalopolis and purple for World city, add achievements, 1 world city, 5 land credits and
an achievement, 3 world cities, achievement + 10 land credits, 5 world cities, unique customization, 10 world cities,
20, unique customization and platinum achievement, 50 world cities = obsidian achievement and 3 unique customization".

## The ladder

A city earns the next title when a finished building stands on every one of its blocks and it has at least this many
buildings. One step a save, so the block a title adds has to be filled before the next.

| Step | Title | Buildings | Blocks | Border |
|---|---|---|---|---|
| 1 | Village | 4 | +1 | white |
| 2 | Small Town | 5 | +1 | grey |
| 3 | Town | 6 | +1 | bronze |
| 4 | City | 8 | +1 | green |
| 5 | Great City | 10 | +1 | teal |
| 6 | Metropolis | 15 | +1 | cyan |
| 7 | Megalopolis | 20 | +1 | blue |
| 8 | World City | 25 | none (it has all 25 blocks already) | purple |

White, grey, green, blue and purple are the owner's. Bronze, teal and cyan, for the three titles that were there
before, are this build's choice: change `c` in `BLK_TI` and the `.ti-<colour>` rules to change them.

Each title still pays 2 land credits as a deed (`DL_TITLE`). A Town of before counts as three titles, so nations with
titled cities get back pay for Village and Small Town (and City, for a Great City or Metropolis) at their next save.

## The record

`c.tl` is the step reached (1 to 8). `c.ti` (1 to 3: Town, Great City, Metropolis) is what records had before; every
title still writes it, for pages on an older build. `blkTi` reads the higher of the two. A page on an older build drops
`tl` when it saves; the city keeps its old title through `ti` and earns the new steps again, one a save. Deeds and
achievements are never taken back, so nothing pays twice.

## Where it shows

- the city cards on the Cities overview: the border in the title's colour, and the title chip;
- the list beside a city: the border, and the title for screen readers;
- the title chip on the city page and the Nation page's list of cities;
- the Cities table: a Title column, sortable;
- the cards' Sort menu: Title, biggest first, and Title, smallest first (kept across a reload).

## Achievements

| Id | Name | Tier | Goal | Land credits | Gives |
|---|---|---|---|---|---|
| land-tivil | Parish Pump | Bronze | a Village | | |
| land-tismall | Main Street | Bronze | a Small Town | | |
| land-ticity | City Limits | Silver | a City | | |
| land-timega | Concrete Horizon | Gold | a Megalopolis | | |
| land-wc1 | Centre of the World | Gold | a World City | 5 | |
| land-wc3 | Global Village | Gold | 3 World Cities | 10 | |
| land-wc5 | Skyline Collector | Gold | 5 World Cities | | the epithet "the Cosmopolitan" |
| land-wc10 | A World of Cities | Platinum | 10 World Cities | 20 | the accent Platinum |
| land-wc50 | Ecumenopolis | Obsidian (secret) | 50 World Cities | 20 (the tier's) | the Skyline charge and flag emblem, the epithet "the Thousand-Spired", the accent City Lights |

The land credits are the achievement's own: `lc` on an achievement replaces its tier's (`achLc`). Platinum would pay
10 and Obsidian 20 by tier; A World of Cities pays the 20 the owner asked for. Town Charter, Civic Ambition, The Big
Smoke and Bright Lights find their titles by name now. Chartered Realm asks for every city to be a Town or more, as it
did when Town was the first title.

Tests: `test/city-blocks.test.mjs` (the ladder, the record, the blocks, the toasts), `test/city-titles.test.mjs` (the
achievements, the rewards, the borders, the sort) and `test/deed-credits.test.mjs`.

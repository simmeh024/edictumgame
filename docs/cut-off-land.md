# Land cut off from your capital

Asked by the owner on 1 December 2026: "add a small resource cost to places not connected by land hexes, the further
away the costlier", ideas first. Of 24 ideas the owner picked 2 and 3 (what counts as cut off, grouped into places),
4 (a bridge or a sea tunnel joins it), 6 (the gap measured to the nearest connected land), 13 (the square root of the
gap), 19 (a Harbour of its own), 20 (the Blue-Water Navy law), 21 (a shipping connection) and 24 (where it shows),
and chose goods, oil and food as the resources, food being the sink the economy wants most.

Two things leave a nation holding land it cannot walk to: **harbour annexation**, which claims a free shore up to
`MP_CLAIM_REACH` hexes across water, and **war**, since the 20 November change leaves the hexes a conquest cuts off
with their holder (`test/war-cut-off.test.mjs`) instead of dropping them. Both now cost materials a day.

Since 24 December 2026 (VIT-71C8R) a **capital that falls** can do so too: its government moves to another city, and the
land round the old capital stays with whoever held it (`capSeats`, `test/capital-land.test.mjs`) instead of going back to
nobody. What the nation still holds there is cut off from its new capital until it is joined again. Since 2 January 2027 a
nation may also **move its capital** itself (docs/move-capital.md): what is cut off is then counted from the new one, and the
page says beforehand what that will take a day.

- **Game**: the block "land cut off from your capital (1 December 2026)" at the end of `game/edictum.html`. No server
  part and nothing on a record: it is worked out fresh from the map on every pass, so a later change to a region's
  grid cannot bill a nation for hexes that have moved.

## What counts

`mpCutReach` flood fills the nation's own land out from its capital over the six neighbours. Land the fill misses is
cut off, whichever landmass it sits on, so a pocket an enemy corridor cut off counts as much as an island does. Only
land counts: a lake or sea hex you hold is water and pays nothing. `mpCutPlaces` then fills the cut-off hexes among
themselves into **places**, each with one gap and one bill, so every hex of an island is priced off the island's
distance rather than its own.

A **bridge** or a **sea tunnel** that is Active counts as land for the fill (`mpCutJumps`, the two ends from
`mpLiveCells`), so the thing you built to span the water ends the charge outright. One still under construction, or
cut, joins nothing.

## What it costs

| Rule | Value |
|---|---|
| A hex a day | 0.06 food, 0.04 goods, 0.03 oil (`MP_CUT.rate`) |
| A city out there | 0.4 food a day more (`MP_CUT.cityFood`) |
| The gap | hexes of water or foreign land between the place and the nearest connected land, 1 at least, `MP_CUT.gapMax` (36) at most |
| Distance | the bill times the square root of the gap |
| A completed Harbour in the place | half (`MP_CUT.harbour`) |
| A working shipping connection to it | 30% off (`MP_CUT.ship`) |
| The Blue-Water Navy law | 20% off (`MP_CUT.navy`) |
| A place whose whole bill is under 0.05 a day | pays nothing (`MP_CUT.min`) |

All three reductions together leave 28% of the bill. A three-hex island three hexes off your coast takes about 0.31
food, 0.21 goods and 0.16 oil a day; with a Harbour of its own, a lane and the navy law, under a tenth of each.
Computer nations pay nothing, as with railway upkeep.

The charge rides on the city aggregate as `a.upX`, which `economy()` adds to demand beside `a.up`, so **building
upkeep keeps its own honest figure** and this gets a line of its own.

## Where it shows

- The stockpile's breakdown, on its own line: "Land cut off from your capital (n hexes in k places)", for food,
  goods and oil.
- The map's hex panel: the place, its hexes, its cities, its gap, what it takes a day, what has already brought it
  down and what else would.
- The map tooltip on any cut-off hex.
- Dashed red shading on the main map, under **Land cut off** in the map key (on by default, `mp-cut`), with a line in
  the legend. A free place is shaded fainter.
- **Plan expansion**: a line saying how many hexes of the plan would be cut off, across what gap, and what holding
  them would take a day before a harbour of their own.
- Help › City influence, transport and island annexation, a paragraph of its own.
- Two achievements: `land-cut1` **Across the Water** (bronze) and `land-cut2` **Well Provisioned** (silver).

## Tests

- `test/cut-off-land.test.mjs` (in `test:fx`): the game's own `mpCut*` code cut from its source and run on a small
  map, a mainland strip with islands off its east coast.
- `test/cut-off-land-page.mjs` (`npm run test:cut-off-land`): the running page. It raises a real artificial island off
  a founded nation's coast, then checks the place, the bill, that `economy()` charges it as demand while building
  upkeep is left alone, the breakdown's line, the hex panel, the map key and legend, and the two achievements. Light,
  and dark on a phone.

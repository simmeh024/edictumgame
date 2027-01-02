# Moving the capital

Asked by the owner on 2 January 2027: "allow nations to move the capital, so make another city the capital and note this in
the dispatch".

On the Cities page, a city's **More** tab has **Make it the capital…** beside Rename and Abandon. It opens a panel that says
what the move would change, in the figures of this nation, or why it cannot be done now. The capital's own page says where to
find it. All of it is in `game/parts/js/2027-01-13-move-capital.js`, but for the land rules, which every page needs at once.

## The rules

| Rule | Why |
| --- | --- |
| Any other city of the nation, a captured one it kept too | |
| Free of charge, once every 30 days (`CMV.days`) | the next one is known beforehand, and a capital cannot hop about |
| Not at war, and not with a casus belli open on either side (`cquHeld(1)`) | a city an enemy may come for cannot become the capital to keep it out of reach |
| Not while hidden, or while the map is still loading | |
| Not in a colony that is not joined to the homeland (`lndGeo`) | a colony is measured from the homeland, where the capital is |
| Every land hex next to the city is the nation's, one at least | the capital's hex and the six round it are always its own |
| 5 hexes (`MIN_CAP_DIST`) from any other capital | as for a new nation |

## What it changes

- **The land: nothing.** The holder of every hex stays the same, and so do the land credits the claims cost
  (`test/move-capital.test.mjs` lays out the map before and after). The core of 16 hexes stays round the first capital, so a
  move gives no free land, and the city left behind is an ordinary city on it.
- **Claims.** New ones are measured from the new capital. Those made while the old one stood keep its reach. The 2 hexes
  round a capital that nobody else may claim go with it; what others claimed there wrongly before the move stays wrong.
- **Blocks and people.** The new capital has the capital's room for buildings and its share of the people. The old one keeps
  every building, above its new room as well, and builds nothing until there is room. For the age bonus, a city made the
  capital counts from its own founding.
- **Cut-off land** is counted from the new capital (docs/cut-off-land.md).
- **Sieges.** Free hexes round a moved capital do not shield it.

## The record

`n.loc`, `n.capital` and the first place in `n.cities` go to the new capital; the old city gets the old name (40 characters
at most, where a player types 30). `n.cpm` has one entry for each move, the oldest first:
`{c: the hex it left, s: since when the capital stood there, t: when it left}`, 60 at most, of which the first always stays.
It ends with the nation's land: another founding, another region or a long sleep (`landFrom`, `capMoves`).

It is a field every player reads, and the map is laid out by it: `capPast` in `territory()` turns the moves and the falls of
a nation into the seats it had. Pages from before would lay out the land otherwise, so `SAVE_BV` is 16 (docs/old-pages.md):
a page that does not know the field cannot save over a nation that moved. A page left open on an older build may draw the
land round that nation wrongly until it is loaded again.

## When a capital falls

The server (`functions/war-rules.js`) goes by the record once it was saved after the last fall (`capAt`): its first city is
the capital. Until then the capital is where the government fled, as before. The city it once fled to, and left again, is a
city like any other and can take the government in again. The capital at the moment of the siege names the siege.

## Where it is reported

The log line `capmove` (`a` the old name, `b` the new, `fx` the land it stands in) is a story in the Daily Dispatch
(`DSP_LOG.capmove`, politics, weight 8), a line in the region's happenings, in the nation's history and Statistics, and a
subject for the Flock. The Atlas names each move. How to play has a page for it (`#help/capital`).

## Tests

`test/move-capital.test.mjs` (land, rules, record, server) and `test/move-capital-e2e.mjs` (the button, the panel, the save
and the Dispatch, in a browser).

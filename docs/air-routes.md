# Airports and air routes (28 December 2026)

The owner asked for trade routes and joint ventures for Airports, two or three tiers with specialisations, a range that
players grow by upgrading the Airport, and a separate overview of the air routes. From 22 ideas they chose parts 1 and 2:
the tiers, the ranges, own routes and the page (1), then trade by air, passenger routes and joint air routes (2). Part 3
(specialisations of tier III, seaplanes, jobs for planes and the rest of the list) is not built.

**Every number below is a proposal, not the owner's decision**, until they say otherwise. They are together in
`AIR_RULES` (0050) and `BTIER.airport` (the part), so changing one is changing one place.

Code: `game/parts/js/2026-12-28-air-routes.js` holds the tiers, which routes fly and what they give; `AIR_RULES` stands in
`0050-war-alliances-and-spies.js` beside `JV_RULES`, as the cities read it before the dated parts have run. The menu,
notices, the marks on a trade deal and How to play are in `2026-12-28-air-words.js`, which loads after the game. The page is
`game/lazy/airroutes.js`. Joint air routes are in the Ventures code: 0860, `functions/venture-rules.js` and
`functions/ventures.js`. Tests: `test/air-routes.test.mjs` (quick), `test/ventures.test.mjs`, and `npm run test:air-routes-page`.

## The Airport's tiers

| Tier | Name | Range | Each upgrade | Gates |
| --- | --- | --- | --- | --- |
| I | Airport | 40 hexes | +5 (65 at gold) | 1 |
| II | International Airport | 90 hexes | +10 (140 at gold II) | 2 |
| III | Intercontinental Airport | the whole region | – | 3 |

- **Tier II** is a retool to one of three lines: the **Freight Terminal** (24 goods, one more trade deal, deals by air
  deliver 5% more), the **Passenger Terminal** (18 goods, mood and Tourism, passenger routes earn half as much again) and the
  **Engineering Base** (18 goods, Science, 25 hexes more range, its flights burn half the oil).
- **Tier III** has one line, which does the work of all three. Its retool and upgrades take gold bars, as the Harbour's do.
- **The longer range of the two Airports counts.** A newcomer with a small Airport is reached by a big neighbour, and may
  then fly back over the same way.
- A computer nation has an Airport in its capital, tier I. Joint ventures already took its towns that way.

## The routes

A route is an entry in the nation's own record, `n.air`: `{id, k, a, b, t, reg, to?, d?}`, from the Airport on hex `a` to
the one on hex `b`. `k` is `own`, `pax` (passengers) or `deal` (a trade deal, `d` its id). A nation keeps twelve at most,
and an Airport as many as it has gates. Opening one costs 40 goods. Nothing is written in anyone else's record: every page
works out from the saved records which routes fly, as it does for roads and trade.

- **Own route:** both cities make 5% more (once, however many routes meet there), and a city linked by air to the capital
  gets the mood of a linked city. It does **not** end the cost of cut-off land (docs/cut-off-land.md): that rule is about
  land, and a flight would make it free to scatter cities.
- **Passenger route:** no trade deal needed. The one who flies earns 1 to 6 goods a day by the other's Tourism, the host half
  of that by its guest's, and the opener gains 5 goodwill, taken back when it closes the route. A host earns from its twelve
  best arrivals, so a hundred small nations cannot make one rich.
- **Trade by air:** the deal passes every navy. Whoever opens the route pays the oil. Sanctions and customs still apply.
- **Oil:** 0.5 a day and 1 more for every 60 hexes.
- **Grounded** when an Airport at either end is gone or being lost, out of range or without a gate, in a war or under an
  embargo between the two, or when the deal has ended or is stopped. A grounded route burns nothing, gives nothing, keeps
  its gate and flies again by itself.

## Joint air routes

A joint venture of kind `air`. The offer, answer, notice period, levels and break-up are the Ventures code's. What differs:

- No shared border and no land between them. Its path is its two ends, and both must have a finished Airport within reach.
- Each half costs 200 goods, 120 iron and 100 oil, and it takes 12 hours. Both cities make 6% more and deals between the two
  deliver 5% more. It counts for the region's network (docs/region-ventures.md).
- **Three places of its own**, beside the five for roads, railways, bridges and tunnels, so it never pushes one out.
- It takes no gate. The two share its oil.
- It is proposed on the Air routes page only. The Ventures form and the board of partner calls leave it out, as both are
  about neighbours.
- The server refuses an offer when an end has no finished Airport in the saved record (`jv_air`). As with every venture, the
  range is the page's to judge: the server does not know the map's distances.

## The page

Air routes stands in the menu under Abroad once a nation has an Airport. It has a departures board (and arrivals: the
passenger routes others fly to it), an air map with the range rings, and the nation's Airports with what the next upgrade
brings within reach. The map is a canvas and cannot be read by a screen reader, so a list beside it names every Airport and
does the same. The planes stand still for players who prefer less motion.

## An older page

An older page would take a tier II Airport back to tier I and drop a joint air route's proposal when it saves, so `SAVE_BV`
is 3 (docs/old-pages.md).

# Airports and air routes (28 December 2026)

The owner asked for trade routes and joint ventures for Airports, two or three tiers with specialisations, a range that
players grow by upgrading the Airport, and a separate overview of the air routes. From 22 ideas they chose parts 1 and 2:
the tiers, the ranges, own routes and the page (1), then trade by air, passenger routes and joint air routes (2). On
29 December they asked for part 3: two specialisations of tier III, shared airlines, partners by air on the venture board, a
layer on the World map, storms that delay flights, an airline's name and paint, and flights to other regions.

**Not built:** extra aircraft designs in the Shop (idea 21 named them): a product needs a price, which is the owner's. And
long-haul flights go to a region's computer nations, not to its players: trade and joint ventures stay within one region.

**The numbers are signed off**: the owner kept those of parts 3 and 4 as listed on 29 December 2026. They are together in
`AIR_RULES` (0050) and `BTIER.airport` (the part), so changing one is changing one place.

Code: `game/parts/js/2026-12-28-air-routes.js` holds the tiers, which routes fly and what they give; `AIR_RULES` stands in
`0050-war-alliances-and-spies.js` beside `JV_RULES`, as the cities read it before the dated parts have run. The menu,
notices, the marks on a trade deal, How to play and a shared airline's stations (`airLineSite`) are in
`2026-12-28-air-words.js`, and the World map's layer and the aircraft's drawing in `2026-12-29-air-map.js`; both load after the
game. The page is `game/lazy/airroutes.js`. Joint air routes and shared airlines are in the Ventures code: 0860, `2026-12-17-wider-ventures.js`,
`2026-12-17-trunk-line.js` (the board), `functions/venture-rules.js` and `functions/ventures.js`. Tests: `test/air-routes.test.mjs` (quick), `test/ventures.test.mjs`, and in a browser `npm run test:air-routes-page`, `test:air-skies-page` and `test:air-flights-page`.

## The Airport's tiers

| Tier | Name | Range | Each upgrade | Gates |
| --- | --- | --- | --- | --- |
| I | Airport | 40 hexes | +5 (65 at gold) | 1 |
| II | International Airport | 90 hexes | +10 (140 at gold II) | 2 |
| III | Intercontinental Airport | the whole region | – | 3 |

- **Tier II** is a retool to one of three lines: the **Freight Terminal** (24 goods, one more trade deal, deals by air
  deliver 5% more and their cargo burns half the oil), the **Passenger Terminal** (18 goods, mood and Tourism, passenger routes earn half as much again) and the
  **Engineering Base** (18 goods, Science, 25 hexes more range, its flights burn half the oil).
- **Tier III** does the work of all three, in one of two lines. Its retool and upgrades take gold bars, as the Harbour's do.
  The **Air Freight Hub**: 36 goods, two more trade deals, deals by air deliver 10% more. The **Grand Terminal**: 32 goods,
  more mood and Tourism, passenger and long-haul routes earn twice as much, one more deal, 5% more delivered. An Airport from
  the day tier III had one line (`world`, 28 December) is an Air Freight Hub.
- **The longer range of the two Airports counts.** A newcomer with a small Airport is reached by a big neighbour, and may
  then fly back over the same way.
- A computer nation has an Airport in its capital, tier I. Joint ventures already took its towns that way.

- **More gates than the tier's** come from ten random edicts (docs/gate-edicts.md): one or two at a time, for good, at most
  four on one Airport (`AIR_RULES.more`; `gx` on the building).

## Orders by air (29 December 2026)

The owner: "airline trade should be capped at orders of 1000 each and take oil (depending on the size of the cargo), normal
trade is cheap but needs a lot of it, airline routes should be another level to it, also passengers should bring more tourism".
Read as: a daily deal has two levels. The one-time Nation market is something else, and has no limit.

| | By land and sea | By air |
| --- | --- | --- |
| At most, a day of each side | 100 (`AIR_RULES.land`, as it always was) | 1,000 (`AIR_RULES.order`) |
| Costs to send | nothing | 1 oil a day for every 25 units on board, both ways together (`AIR_RULES.unit`), beside the flight's own |
| Needs | nothing | an Airport within reach at both ends, a gate, 40 goods to open |
| A navy in the way | takes half | nothing |

- Two orders of 1,000 both ways are 80 oil a day; 40 from a Freight Terminal, an Engineering Base or a tier III Airport. The
  oil follows what is on board (`airFreight`, from `economy()`), not what was ordered. A nation of 25 to 50 million people
  banks about 115 oil a day, one of over 200 million about 470 (docs/ca-economy.md).
- **The form** on the Trade page asks how it travels (`airDealField`). By air, `airFor` finds the nearest pair of Airports
  with a gate free, the preview says what the oil comes to, and the flight opens in the same save as the offer
  (`airOpenDeal`). Until the other answers it waits (`w`, state `wait`): it holds its gate and burns nothing.
- **An order over 100 that nobody flies** (`airShare`) moves 100 a day of its larger side and the other in proportion, and asks
  no more than that of either nation's output. A page changed by hand to sign 1,000 without a flight gets 100.
- `airTick` (every 8 seconds) closes the flight of a deal that is over, so that its gate is free (`airTidy`): refused, withdrawn or
  lapsed gives the 40 goods back, ended does not. It never acts on a record that is missing.
- A record keeps amounts up to 1,000 (`normalize`, 0410). A page from before would cut them to 100 and save that: `SAVE_BV` 4
  stops it, as it does for the new Airports.

## What passengers bring

While it flies, a passenger or long-haul route brings the one who flies it Tourism +2, or +3 from a Passenger Terminal or a
tier III Airport, and a passenger route brings its host +1 (its 36 best arrivals, so fifteen fill the limit). A nation has at most +15 of it
(`AIR_RULES.tour`, `airTourOf`). It is part of the Tourism figure itself, so it counts wherever Tourism does; `n.airt` says how
much of the figure it is, and `airTourSync` adds or takes back the difference. Grounded or closed, it goes; what the limit of 100
cut off is not counted, and comes when there is room. The Tourism an Airport brings on opening is separate, and stays.

## The routes

A route is an entry in the nation's own record, `n.air`: `{id, k, a, b, t, reg, to?, d?, w?}`, from the Airport on hex `a` to
the one on hex `b`. `k` is `own`, `pax` (passengers) or `deal` (a trade deal, `d` its id). A nation keeps 224 at most
(`AIR_RULES.max`; twelve until 31 December 2026, when the owner raised it), and an Airport as many as it has gates, so in
practice the gates are the limit. Opening one costs 40 goods. Nothing is written in anyone else's record: every page
works out from the saved records which routes fly, as it does for roads and trade.

- **Own route:** both cities make 5% more (once, however many routes meet there), and a city linked by air to the capital
  gets the mood of a linked city. It does **not** end the cost of cut-off land (docs/cut-off-land.md): that rule is about
  land, and a flight would make it free to scatter cities.
- **Passenger route:** no trade deal needed. The one who flies earns 1 to 6 goods a day by the other's Tourism, the host half
  of that by its guest's, and the opener gains 5 goodwill, taken back when it closes the route. A host earns from its 36
  best arrivals (`AIR_RULES.guests`; twelve until 31 December 2026), so a hundred small nations cannot make one rich. Its visitors bring Tourism too, see below.
- **Trade by air:** the deal passes every navy. Whoever opens the route pays the oil. Sanctions and customs still apply. See
  "Orders by air".
- **Oil:** 0.75 a day and 1 more for every 40 hexes (`AIR_RULES.oil`), and for trade 1 more for every 25 units on board. It was
  0.5 and 1 for every 60 until 31 December 2026, when a host came to earn from three times as many arrivals. The owner first
  thought of three times the oil, but then only 35% of ordinary passenger routes would earn more than they burn, and 88% do at
  half as much again (98% before). The cargo's part stayed.
- **Grounded** when an Airport at either end is gone or being lost, out of range or without a gate, in a war or under an
  embargo between the two, or when the deal has ended or is stopped. A grounded route burns nothing, gives nothing, keeps
  its gate and flies again by itself.

- **Long haul** (`{id, k: 'far', a, t, reg, rg, to}`, no `b`): from a tier III Airport to a computer nation `to` of another open
  region `rg`. 120 goods and 60 oil to open, at most three, each to another region. It earns twice a passenger route's goods by
  the nation's **own** Tourism, as nobody in the other region is involved: nothing is written there and nobody there gains.
  Two regions are 400 to 600 hexes apart, by where they lie on the Great Map (`airFarD`, docs/great-map.md).
  The first nation of a region to open a route to another region is named in its region's chat (`rcRoute`,
  docs/region-chat.md).

## Weather

A storm, a blizzard, fog or a dust storm delays a route while its edge is within 10 hexes of either Airport (`airStorm`,
`AIR_RULES.wx.near`; the weather is the map's own, 0260, the same for everyone). Counting only what lies right over an Airport, a
route would be delayed some two hours a month, too seldom to notice. Measured on the
first region's map over 60 days: a route is delayed 2.6% of the time, on about half of all days, and at worst a quarter of one. The board says so and names the storm. What it costs: a passenger or long-haul route
earns less by the share of the past 24 hours in which it was delayed (`airLate`, a look every half hour). So a storm takes a
little at a time and gives it back a day later, and nobody loses a day's goods for looking at the wrong moment. Own routes,
deals and joint routes only show the delay: stopping a trade deal for an hour of fog would be a nuisance with no choice in it.

## Joint air routes

A joint venture of kind `air`. The offer, answer, notice period, levels and break-up are the Ventures code's. What differs:

- No shared border and no land between them. Its path is its two ends, and both must have a finished Airport within reach.
- Each half costs 200 goods, 120 iron and 100 oil, and it takes 12 hours. Both cities make 6% more and deals between the two
  deliver 5% more. It counts for the region's network (docs/region-ventures.md).
- **Three places of its own**, beside the five for roads, railways, bridges and tunnels, so it never pushes one out.
- It takes no gate. The two share its oil.
- It is proposed on the Air routes page only. The Ventures form leaves it out, as it is about neighbours. The board of partner
  calls has it since 29 December (`JV_CALL.kinds`: `air`, `lair`): a call starts at a finished Airport, and proposing to
  someone who answered opens the Air routes page with their Airport chosen.
- The server refuses an offer when an end has no finished Airport in the saved record (`jv_air`). As with every venture, the
  range is the page's to judge: the server does not know the map's distances.

## Shared airlines

A venture of kind `air` with members (`m`, `c`), as a regional railway has, and a name (`nm`, 3 to 24 characters, through the
chat filter). Three to six nations. What differs from a regional line:

- `m[0]`, who proposes it, is the **hub**: every other member's Airport flies to it, and must be within reach of it (`jvWhole`).
  There is no land between, no right of way and no building round.
- Any member but the hub may leave with notice; if the hub ends it, it ends for all.
- It counts as one of the three joint air routes. Every member shares its oil alike.
- An older server refuses it as unreadable, and the half comes back; an older page shows it as a regional line of the air.

## The nation's airline

`n.aln`: `{n, c, b, p, lg?}`, a name, two of the 24 colours in `AIR_PAINT`, one of six patterns (`AIR_LIV`) and the logo. It is a
new field of the shared half, so everyone sees it and an older page keeps it. A nation without one has `<its name> Airways`,
its flag's colours as near as the paints come, and a logo made of its name (`logoOf`), the same for everyone. The game asks
the server whether the name passes the chat filter before it keeps it (op `airName`, which writes nothing). That is as strong
as the check on a nation's motto: a changed page could still save a rude name, and staff can act on the nation as on any
other text in its record.

`lg` is ten small numbers and the name of an emblem (`airLogoClean`), never a drawing, so nobody can send others a picture of
their own: a player chooses among what is in the game. An emblem is one of the airline's own drawings, a region symbol, a
charge the nation holds for its arms (`c-…`, docs/shared-emblems.md), its flag or its initials.

**In the nation's summary** (31 December 2026, the owner: "if a nation has a national airline include a small paragraph in the
nations summary"). The Overview of a nation with an Airport, finished or being built, has a paragraph on its airline above the
one on its currency (`alOverview`): its name, its livery (its own or the flag's), its home Airport (the highest tier) and how
many others there are, the nations and regions it flies to now, and a word about life on board. The facts are the record's
and the phrases a pick seeded on the nation, so it reads the same for everyone and changes only when the routes do. Grounded
flights are not named. A visitor is not told the city while cities are classified, nor the flights of trade deals while
trade is. Computer nations have no airline.

## The Airline Studio

One of the Studios (Customise, the other Studios' bars, Settings search, the Air routes page, the nation page), open to a
nation with an Airport, finished or being built; free of charge. Its place in the game is
`game/parts/js/2026-12-29-airline-studio.js`; nothing else of it is fetched before it is needed:

| File | What it draws |
| --- | --- |
| `game/lazy/airstudio.js` | the Studio: five tabs (Emblem, Badge, Colours, Name, Aircraft), Undo, Surprise me, Save |
| `game/lazy/airlogo.js` | the logo: emblems, ten badges, seven backgrounds, eight letterings |
| `game/lazy/airfield.js` | the aircraft at its gate, drawn with the laboratory's and embassies' pieces (`labart.js`), by day and by night, with the land of the nation's capital behind it |

- The Emblem tab shows the emblems by kind and finds them by a word.
- A draft is kept on the device like the other Studios' (`sdrKeep`), and the card in Customise says that one waits.
- A save counts for the desk's task "Save a design in one of the Studios", as every Studio in `STU_ALL` does (`stuSaved`).
- The badge and its emblem never have one colour (`airLogoClean` refuses it): choosing the other's colour makes them trade.
- The logo stands on both boards, the aircraft on the maps, and both on the nation page (Honours) for its visitors.

## The World map's layer

**Air routes**, under Movement in the map's layers, off until chosen (`mapOpt('mp-air')`, on this device). Arcs in each airline's
colours with an aircraft on it: the nation's own and those that end with it first, then the 160 longest of the others, of
which at most 90 aircraft fly at once. Dashed: delayed by a storm, or long haul, which leaves the map by a short arc. The list
is worked out once a minute, and nothing is worked out while the layer is off.

## Making a route (31 December 2026)

The owner: "I click one city and it switches automatically over to another one, I just want a route from that city". Until then
the page knew only where a flight goes (`AIRP.to`) and picked the start itself, so a city of one's own that was clicked became
the destination. Now, in `game/lazy/airroutes.js`:

- **The start is chosen** (`AIRP.fr`): the first of one's own cities that is tapped, on the map or in the list, is where the
  route starts, and it stays so until another is chosen in the bar. The next Airport is where it flies. It also stays when a
  route has been opened, for the next one from there. With one Airport there is nothing to choose.
- **Without one the page chooses** (`auto`) and says so: within reach, with a gate free, not flying there yet; of those the
  Airport that leaves the most after its oil (`leaves`), then the nearest. Until then it was the one with the most range to
  spare, however far it stood. The day's weather is left out.
- **The bar** (`barHTML`, `route`) holds From, To, the distance, what the route brings and burns, the gates of the start and
  the button. To another nation it is a passenger route, or the deal the page was opened for, or, once passengers fly there, a
  deal nobody flies; the other ways stand under the map (`pickHTML`).
- **Nothing changes by itself**: a start that is full or out of reach stays, the bar says why, and `otherStart` offers the
  same route from its other end, or another city that could fly it.
- **Gates** are taken where a route starts; landing takes none. They are shown free (open) or taken (filled) in the bar, in
  the list (cities with one free first), on the cards and on the map, where the ring round each city has a part for every
  gate. A city without a gate free is grey. Cities too close together for rings are dots until the map is zoomed in.
- **The list and the map go together** (`tabOf`, `viewOf`): Your cities shows them close by, Other nations as far as the start
  reaches. The map is dragged with a mouse, or with a finger once it is zoomed in, and zoomed with its buttons, two fingers,
  or Ctrl and the wheel (`AIRP.cam`).

## Airspace, landing fees and the destination of the week (30 December 2026)

Part 4, ten ideas the owner picked. The rules are in `game/parts/js/2026-12-30-air-skies.js` (eager), the numbers in `AIR_RULES`
and `TY_RULES.fx.skies`. Every page works them out from the shared records, so everyone sees the same.

- **The destination of the week** (`airDest`), from Monday 00:00 UTC. In even weeks a computer nation's capital, in odd weeks a
  player's city, or the other kind when there is none. The nation is drawn first and its city after that, so ten Airports are
  drawn no more often than one. An Airport takes part once it has stood a week when the week begins, so next week's is known
  now. A passenger route there earns `week.x` times the goods, for both, and `week.tour` more Tourism for the one who flies it.
- **Open skies** (`skies`, docs/treaties.md): a route between the two costs half (`airPrice`; an offer's flight keeps `h: 1`, so
  that a refusal gives back what was paid), no landing fee, and no closed airspace between them.
- **Closed airspace** (`n.airsh {id: {t}}`): at most `shut.max` nations, `shut.gw` goodwill each, a day at least. Between the two
  every passenger and freight route is grounded (`sky`). A flight of theirs to others that would cross this nation's land goes
  round it: every hex of that land under the way (`airCross`) adds a hex to the distance its **oil** is reckoned by. Its reach
  stays what it was, or a nation could ground its neighbours' flights to others. Joint routes, shared airlines and long haul are
  never turned away, and a nation one shares a joint route with cannot be shut out.
- **Landing fees** (`n.airtl {p, t}`): a percentage of what others' passenger routes to this nation earn, moved to it. At fee f,
  `toll.crowd` × f² of the visitors stay away, for both sides, so the highest fee brings less than the one below it for most
  hosts. One change a day; none to be asked of a partner in open skies; computer nations ask none.
- **The oil warning** (`airOilDays`, `n.airlo`): when the stock lasts under `low` days at today's rate and flights burn some of
  it. It goes away at twice that, so a stock about the line warns once.
- **The best routes** (`best` in `game/lazy/airroutes.js`): the three that bring the most units above the oil they burn, one a
  nation, with the week's extra visitors left out of the order; and the card of a nation whose first Airport never flew.
- **The ranking** (`airRank`): destinations, units a day on orders by air, and visitors a day (`head` for every good they spend).
- **Achievements**, a category of their own (`2026-12-30-air-achievements.js`). `n.airs0` is since when the nation cancelled no
  flight: closing one that flies starts it again, closing one that is grounded does not.
- **The staff's figures**: Statistics › Air (`functions/stats-air.js`, `2026-12-30-stats-air.js`), and every night in
  `statsDays` `all.air`.

An older page keeps these fields and does not know them: until it is reloaded it reckons without fees and closed airspace.

## The page

Air routes stands in the menu under Abroad once a nation has an Airport. Since 1 January 2027 it is in four tabs (`AIRP.pg`),
under the row it shares with the Great Map. A nation without an Airport or a flight sees no tabs, but the map and how to get one.

| Tab | Holds |
|---|---|
| **Flights** | what needs the player, the figures, and the board: departures, and behind a button the arrivals (the passenger routes others fly to it) |
| **New route** | the bar From and To, the air map with the range rings and its list, a shared airline being put together, the best routes, the destination of the week and flights to other regions. On a phone a short copy of the bar stays above the menu while the bar is off the screen |
| **Airports** | the nation's Airports with what the next upgrade brings within reach |
| **Airline** | the nation's airline, airspace and landing fees, and the region's airlines ranked |

The map is a canvas and cannot be read by a screen reader, so a list beside it names every Airport and does the same. The planes
stand still for players who prefer less motion. Links from elsewhere (a deal on the Trade page, an answer to a call, the Great
Map) open New route.

**The flights** (1 January 2027, the owner's picks 89, 90, 92 to 97, 99 and 100 of the ideas for the page):

- **What a route really brings.** A city has its 5% once, however many routes meet in it (`airCityFx`), but every route of one's
  own said "+5% output in both cities". `ownGains` puts a city's 5% down to the first of the nation's routes that reaches it, in
  the order they were opened, so the routes together say what the cities gain and no more. One that reaches no new city **adds
  nothing**, unless it alone joins a city to the capital (that city is happier for it), which it then says.
- **After oil.** Every row has what it brings less the oil it burns, units counted one for one. Trade by air and joint routes have
  no such figure: what they are worth is the deal's or the venture's. A flight that burns more than it brings is marked, but not one
  that joins a city to the capital.
- **What needs you** (`needHTML`): grounded flights, flights that burn more than they bring, and free gates with the route that
  pays best. Each has a button to just those.
- **The board** lists flights by the city they start from, folded once there are more than seven, with a total for each city; or all in one
  list, the least or the most left after oil first, or the longest. It can be searched and shown by kind.
- **On the map:** a tap on a flight opens its details and a map of it, that flight lit and all the others faint.
- **Close several** lets the player choose flights and close them in one change, and first says what it frees, saves and costs.

**Upgrades from an Airport's card** (30 December 2026, the owner: "add a upgrade button and upgrade to max as well"). Each card of
"Your Airports" shows the five blocks and has two orders, with their price and hours (`portUps` and `upgrade` in the page):

- **Upgrade to grey** (blue, green ...) orders the next one. While the city's upgrade crew is at work it reads **Queue grey**.
- **Upgrade to max (5)** orders all that are left up to gold: the first starts now, the rest wait in the construction queue, paid
  for. When the materials or the queue's room allow only some of them it says so and offers those: **Upgrade 3 of 5**.
- Max is the last upgrade of the tier the Airport has. A retool to the next tier is a choice between lines, for good, so that stays
  on the Cities page. Upgrades of tier III and IV take gold bars, which never wait in the queue: they are ordered one at a time.

Nothing about upgrades is new here: the plan, the price, the queue's five places and the order itself are the construction
queue's own (`bqUpPlan`, `bqUpQueue`, docs/construction-queue.md), so the server checks them as it does any other.

## An older page

An older page would take a tier II Airport back to tier I and drop a joint air route's proposal when it saves, so `SAVE_BV`
went to 3 (docs/old-pages.md). Part 3 made it 4: an older page would drop a long-haul flight and a shared airline's name.
The limit of 224 routes made it 8: an older page would keep twelve of them.

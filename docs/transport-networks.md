# Transport networks, and joining land across the water

A player asked on 6 December 2026 about an island colony: the city's sea tunnel ends on a plain mainland hex, not at
another city, so once it is done, must a road follow from that end to a city? It need not. The open tunnel joins the
island to the land the capital reaches, which ends its cut-off charge (`docs/cut-off-land.md`), and the city on its
island end gains the tunnel's +12% on its land, +5 mood and 10% faster building. Nothing in the game said so.

Of 12 ideas the owner picked 1-7, 9, 11 and 12. Not picked: 8 (a bonus for a whole network) and 10 (the mouths of
bridges and tunnels counted as road hexes).

- **Game**: the block "transport networks, and joining land across the water (6 December 2026)" in
  `game/edictum.html`, straight after the cut-off land block, plus small changes to `mpRouteStatus`,
  `mpRoutePreview`, `mpTransportHTML`, the Map click, `cxMood`, `cxRoads`, `cxTunnels`, the Ministry of Works notice
  and `mpCutJumps`/`mpCutReach`/`mpCutPlaces` (an `opt` to count a planned crossing as open, or leave a route out).
  No server part and nothing new on a record. A network is worked out fresh from the finished routes and the hexes
  held, like everything else about routes.

## Networks (7)

`mpNets` joins the nation's finished routes into networks wherever two share a hex. Only a route's live hexes count,
the ones still joined to an end (`mpLiveCells`). A road or railway joins each live hex to the next along its path. A
bridge, sea tunnel or shipping connection joins only its two ends. The network the capital's hex is on is the
capital's network. A city whose own hex is on it is **linked to the capital**.

| Rule | Value |
|---|---|
| A city linked to its capital | +3 mood (`MP_NET.mood`), the line "Linked to <capital> by its routes" |
| A city a route touches at all | +5 mood as before, the line renamed "On a road or other route" (it once read "A road to the rest of the nation", which it never checked) |
| The capital itself | no linked line |
| Computer nations | none of this |

A city's mood is worked out while the city list is still being made, so `mpNets` never asks for `cityState`. It is
memoized per territory on the routes, their finish times and which of their hexes are still held.

## Roads from a crossing's end (11)

A road may start at either end of one of the nation's bridges or sea tunnels (`mpMouth`), not only at a city. The
Transport origin list offers those ends as "<terrain> (end of a bridge or sea tunnel)", the Map accepts a click on one,
and `mpRouteStatus` no longer calls such a road "Origin city lost".

## Saying what a crossing does (1, 2, 3)

- **Preview** (`mpRouteGains`, `mpGainsHTML`): under "What it does", each city on the route and the bonus it gains
  over what it has now; a plain hex at an end, named by its terrain ("a marsh hex at the far end: no city here, and
  none is needed"); the cut-off land it joins to the capital's, and what that saves a day; the cities it links to the
  capital. Planned bridges and tunnels are counted as open with `mpCutPlaces(..., {add:[r]})`.
- **Warning** when no city sits on either end: no city gains the bonus, but it still joins the land it says it joins.
- **Being built** (`mpSoonText`): each route under construction, under Transport and on the city page, says what it
  will do when it opens.
- **Opened** (`mpOpenNote`): the Ministry of Works notice says what it did ("Wrenhaven is joined to the land of
  Corvana, so its cut-off cost has ended. Wrenhaven gains +12% on its land.").

## The city page (4)

A city on cut-off land gets a section "Across to <capital>'s land" (`cxCrossing`): the crossing from that city, what
it costs, what it saves a day, how soon it pays for itself, and a Build or Bore button, with the approach road box
where one is needed. The Sea tunnels section says a tunnel can end on any hex of your own shore. A city on a route
says whether it is linked to the capital (`mpLinkHTML`); when it is not, it says why and offers a button that shows
the networks on the Map. A capital on no route is told that a road from it starts the network.

## The approach road (6)

Where a planned bridge or sea tunnel ends off the capital's network, `mpApproach` offers the road from that end to the
nearest hex of the network, or to the capital (`mpNearPath`, over land the nation holds). "Build both" pays for and
starts the two together (`mpBuildPair`). It is offered only:

- for a bridge or sea tunnel, by a player nation;
- when there is room for two more routes (`MP_NET_MAX`);
- when the road would link at least one city to the capital that the crossing alone would not;
- with the shorter of the two ends' roads, if both qualify.

## Plan a crossing from the Map (12)

The panel of a cut-off hex (`mpCrossPanel`) offers "Join it to <capital>'s land".

- **Finding a crossing** (`mpCrossing`): it looks for the fewest hexes of open water, up to `MP_TUNNEL` (6), from a
  shore of the place to a shore of the land the capital reaches. Among equally short crossings, one starting on a city
  ranks first (+2), then one ending on a city or on the capital's network (+1). A bridge is used where one reaches
  (`MP_BRIDGE`) and costs less at the Bureau's rates (`GB_VAL`); otherwise a sea tunnel.
- **Which one is shown** (`mpBestCrossing`): the crossing from anywhere on the place is compared with one from each of
  its first four cities. The one that pays for itself soonest wins, then the cheaper one.
- **Payback** (`mpCrossFigures`): its cost at the Bureau's rates, divided by what it gives a day. That is the cut-off
  charge it ends, plus the bonus it adds to its cities' land and production, at the same rates. Over ten years it
  says so, and with nothing gained it says it never pays for itself.
- "Plan this bridge" or "Plan this sea tunnel" opens Transport with the kind, origin and destination filled in.

## The network view (9)

While Transport is open, or with **Network colours** ticked in the map key (`mp-netview`), each network is drawn in a
colour of its own; the capital's is drawn in the accent colour. The switch sits under Movement and shows once the
nation has a finished route, as the other optional layers show only when there is something to show. Cities carry a
ring:

- solid accent: linked to the capital;
- the network's colour: on another network;
- dashed red: on no route.

The legend explains the colours. Under Transport, "Your networks" lists each network with its cities, and the cities
on no route.

## Numbers chosen without the owner

These were my calls; tune them freely:

- **+3 mood** for a linked city (`MP_NET.mood`), on top of the +5 for a route.
- The crossing shown on a cut-off hex is chosen by **payback**, not by price alone, so a dearer tunnel from a city can
  beat a cheaper one from an empty shore.
- The approach road is offered only when it links a new city, and only with room for two routes.

## Tests

- `test/transport-networks.test.mjs` (in `test:fx`): the game's own code cut from its source and run on a small map.
  It has a mainland with a capital and a port, a three-hex island with a city two hexes off its coast, and an islet.
  It covers networks (joining, `add`/`skip`, live hexes only), the mood line, roads from a mouth, the cut-off `opt`,
  gains and the no-city warning, the approach road, the crossing finder and its payback, and the being-built and
  opened texts.
- `test/transport-networks-page.mjs` (`npm run test:transport-networks`, browser suite group 9): the running page.
  It raises a real artificial island off a founded nation's coast with a city on it, then checks:
  - the city page's crossing section;
  - the hex panel and its Plan button;
  - the preview's gains and approach box;
  - that "Build both" starts two routes, the road from the crossing's end;
  - the being-built line;
  - after both open: the cut-off charge gone, the city linked, its mood lines, the notice, the networks list, the map
    key and the mouth origin.

  Light on a desktop, and dark on a phone.

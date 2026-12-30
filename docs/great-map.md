# The Great Map: every region on one map

30 December 2026. With the World Gateway (docs/world-gateway.md) the owner asked for "one giant map that people can scroll
through", with "fake islands" that look real in the blank spaces; for the regions that are not open yet to be on it too,
as bright as the rest ("Keep every region the same brightness"); and for a layout that looks random: mixed, matched and
turned.

Code: `game/lazy/greatmap.js` (the page and the drawing, a lazy page), `game/parts/js/2027-01-02-great-map.js` (its tabs on other pages, flights,
How to play), `WORLD` and `WORLD_AT` in `game/parts/js/2026-12-28-air-routes.js` and, the same table, in
`functions/gateway-rules.js`. Tests: `test/great-map.test.mjs`, `test/great-map-page.mjs`.

The page is called **The Great Map** (`#greatmap`), because "World map" is a map of your own region and "World" the list of
regions.

## Where a player finds it

It is not in the menu (the owner, 30 December 2026: "remove the nav link of the great map, add a tab on the following pages").

- The **World**, **Trade** and **Air routes** pages each have a row of two tabs under their title: the page itself and The Great Map
  (`wmRow`). On Trade it stands above the Board of Trade's own tabs.
- On the **map** page it stands between World map and Expeditions, in the row that Expeditions and the Atlas share (`mapTabs`).
- The Great Map draws the row of the page it was opened from (`WMP.from`), so the way back is where the player left it, and the menu
  marks that page. Opened by its address or from the World Gateway page, it has the World page's row.
- The search (Ctrl or Cmd + K) still finds it. A menu a player had arranged with it simply leaves it out.
- A visitor or observer of another region has no Great Map, and so no tab to it.

## What a player sees

- All 39 regions, each with its own coasts, mountains, rivers and lakes as its players know them, on one round world: go far
  enough east and you come back from the west. Regions that are not open yet look like the others and say "Not open yet".
- Between them some hundreds of uncharted islands, single ones, chains and atolls, with invented names. Nobody can settle there,
  and the page says so.
- The capitals of the computer nations; in the player's own region every nation, with the player's own in gold.
- The flights between regions, each with its aircraft in the airline's colours: the links of the World Gateway and the long-haul
  flights. A tap on a region, nation, island or aircraft tells what it is, with a button to its page.
- Drag, scroll, pinch, the buttons or the keyboard move and zoom it; "Whole world", "My nation", a list to go to a region, and a full screen.
  A table under the map holds the same for those who would rather read.

## Where the regions lie

`WORLD_AT[region] = [x, y, turned]`: the middle of the region on a world of 4,400 by 2,760 hexes, and how far it is turned, in
degrees. The places were drawn at random within the climate each region has (cold ones north or far south), then pushed
apart until none touched; they are fixed now, because the distance of a long-haul flight follows from them (`airFarD`, `farHexes`:
400 hexes between the closest two, 600 between the two furthest apart). Move one and every flight there costs something else.

A **new region** needs a place in both tables: choose a stretch with only islands, at least 5 hexes from its neighbours
(the test measures it). The islands make way by themselves; those near it may change shape, as they are worked out from
where the regions are.

The hidden test region is in neither table, so it is not on the map, in the list, or anywhere a link can go.

## How it is drawn

The picture is made of tiles of 256 pixels at seven scales, drawn by `worldCore`, a function that stands alone: its text is what
two background workers run, and the page itself where a browser has none. The regions' land comes from the baked map files
every region already has (`assets/maps-<region>`), fetched when a tile first shows a part of that region, so a look at one corner
costs a few of them (8 to 12 KB each) and nothing is loaded before the page is opened. The islands take no files: they are
worked out from whole-number noise with a fixed seed, so they are the same in every browser. Their coasts, hills, snow and beaches
use the same paints as the regions, and the coasts of both are bent a little, so that no region ends in a straight line.

180 tiles at most are kept. Nothing is drawn while the page is hidden, and with "less motion" the aircraft stand still and the
map jumps instead of gliding.

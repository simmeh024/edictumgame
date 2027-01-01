# The Southern Reaches and the lost tribes

Asked by the owner on 4 December 2026: "expand the maps of all current regions one more time, big lands to
accommodate more players, add some lost tribes for expeditions, make sure extending it again won't break the map like
last time". The owner chose about 20,000 hexes of new land a region, the region cap kept at 250, tribes that can be
attacked and taken as well as courted, and everything deployed at once. Asked the same day to make the map easier to
move about on slow computers and phones, which is the last part of this page.

## Why it cannot break the map

A hex is numbered `row × MAP_COLS + column`. The frontier (19 November 2026) widened every row, so every hex got a new
number and every record had to be moved (`remapFront`). The Southern Reaches only add **rows below** the map, as wide
as they were: the map players lived on until now is exactly the first `FRONT_N = MAP_COLS × FRONT_ROWS` hexes of the
map as it is now. Nothing a nation holds moves, and no record is rewritten.

- **The grid**: `regGrid` gives each region `fr` (the old rows) and `rows` (with the new ones): `SOUTH_GAP` rows of open
  sea first, so no old landmass grows or joins a new one, then land for `southLand(R)` hexes (`SOUTH_LAND` ± 5%), and a
  margin. `genMap` makes the old map with the old generator and the new land on its own (`southT0` masks the old rows),
  then joins them.
- **Everything drawn from the whole map** is drawn on the old map as it was, and the new land's draws come after it:
  sites (the old list keeps its indices; the new land's sites, lost places and tribes are appended), iron deposits,
  fishing grounds, rivers (`rvFrontIt` makes the old network on the old rows, `rvSouthIt` adds the new land's), range
  and water names, the deep sea and the fleeting finds. Finds dealt by time use the new land only from
  `SOUTH_AT = Date.UTC(2026,11,8)`. **That date must not come before the deploy**: a find already shown on the old map
  would otherwise move. Bump it if the release slips.
- **Map version 6**: `MAP_VER` 6, and `MAP_NUM` 5 marks the version that numbers its hexes the same way (`mapSame`,
  `mapSouth`), so a version-5 record is read hex for hex and only its marks move on.
- **Latitude**: the old rows keep theirs (`regLat0`); the new rows run on to at most 80° (Meridian's would have reached
  96° S).
- **Checked**: `test/south-reaches.test.mjs` pins fingerprints of four regions' old maps taken from main before the
  change (terrain, coasts, biomes, landmass names and sizes, computer capitals, deposits). Before release, a full-game
  comparison against main of every draw on the old map, river banks included, found all 27 regions identical.

## The lost tribes

Six villages a region, all on the new land (`TRIBE_N`), at most two of a kind, more than `TRIBE_GAP` hexes apart, in a
biome their kind suits: reed folk, horse clans, cliff dwellers, forest people, salt nomads and island fishers
(`TRIBE_KINDS`). Terra, which did not grow, has none.

- **One draw for both sides**: `tribeDraw`, between the `tribes-core` marks in `game/edictum.html`, depends on the map
  alone. The page appends its result to the sites; `tools/build-civic.mjs` runs the same code on the same map and
  writes `regions[].tribes` (`[hex, kind, name, people]`) into `functions/civic-data.json`, which CI checks with
  `--check`.
- **Their own name**: a tribe keeps the name drawn for it ("the Habaar"), which the referee and first contact use, so
  its finder names nothing. The report of first contact says so, its rumour promises "First contact" (not "You name
  it"), the register shows "First contact by you" with no Rename, and `nameSite` refuses a tribe (bug VIT-RMI4B,
  12 Dec 2026: the report said "the name is yours to give" and no name box came).
- **First contact**: an expedition that finds a tribe's village makes it known to the referee (`functions/free-cities.js`
  op `meet`), which keeps it as a free city of kind `tribe`, but only for a hex that is one of the region's tribes. A
  first-contact edict follows, one per kind (`TB_ISSUES`, pushed after every other edict so no edict number moves).
- **Courted**: envoys, trade, gifts for its elders and asking its people to join use the free cities' own flow
  (goodwill, `court`, `buy`, `vote`).
- **Attacked**: `storm`. The game works out the odds, the nation's army against the tribe's warriors (`tribeOdds`), and
  the referee holds them to 5–95%, rolls, allows one attack a nation every 20 hours (`FC_STORM_MS`) and, on a win, takes
  the village with a third of its people fled (`FC_STORM_LOSS`). A lost attack ends that nation's goodwill there. A
  village taken counts as harsh for a month (`tbstorm`, as razing and sacking do): no free city or tribe joins that
  nation meanwhile.
- **Kept free**: until it joins a nation, a village and the six hexes round it can't be claimed or grown onto
  (`tribeBlk`, `tribeHeld`), and no nation is founded within `TRIBE_KEEP` hexes of one.

## Landing parties to the Southern Reaches

Since 4 December 2026 (game/edictum.html, "landing parties and colonies"):

- **Six colonies**: `LND_RULES.slots` is 6 (3 before). As before, each colony that has a city opens the next.
- **Open to every nation with a Harbour**: a coast of the new land (`lndSouth`: a hex at or after `FRONT_N`) takes a
  peaceful landing from any nation with a finished Harbour. The nation does not need to be boxed in, on an island or
  large (`lndWho`), and the coast can be any distance away by sea. `lndSouthTo` finds every southern coast the
  nation's harbours reach, with one sea search from all of them at once, kept until the harbours change. Coasts in the
  old map keep the old rules: eligibility, and each Harbour's reach of up to `LND_RULES.max` (60; 70 since 13 December 2026) hexes.
- **Counted as 60 hexes at most** (70 since 13 December 2026; `lndSailed`): a voyage to the new land is costed, timed, stored (`d`) and kept
  (upkeep, and the weaker attacks from far colonies) as at most `LND_RULES.max` hexes of sea. The true distance only
  shows in the plan and the map's tooltip (`sea`). Records stay within the old bounds (`lndCleanV`/`lndCleanC` clamp
  `d` to 65), so a page from before this change reads them unchanged.
- **Unchanged**: hostile landings (30 hexes, a war of conquest), abandoned coasts in the old map (eligibility as
  before; on the new land open to all), and the referee: peaceful landings never went through it, and its
  `abandon` seal checks only how long the coast's nation has gone unplayed.

### A city for each colony (6 December 2026)

Every colony a nation holds opens one more city to found, whatever its kind (Trading Post, Settlement or Garrison,
a hostile landing's beachhead too), up to `COL_CITIES` (6, as many as `LND_RULES.slots`). The city may be founded in
the colony or at home. `lndCityCols(T,i)` counts the colonies in `lndGeo` that still hold land: one apart from the
homeland, or one grown into it (still a colony settled). Since 1 January 2027 a colony whose land has grown into
another colony's (`K.into`) counts too: until then the claim that joined two colonies lowered the limit by one, and
nothing said so. A colony that has lost its land counts no more; a city founded with its place stands, and only the
next is stopped. A `maxCities` wrapper
in the landing section adds the count. `MAX_CITIES` is `MILE_CITIES + 21 + COL_CITIES`: 82, up from 76, so the six
fit on top of every other unlock. Colonies on the Moon or Mars are not landing-party colonies and add nothing.

Where players see it: the help on cities and on landing parties, the landing plan ("It opens one more city…" while
fewer than six are held), the toast when a colony is founded or a beachhead becomes a Garrison, and the limit
messages on the Cities page and the map (`cityColHint`, shown while a Harbour could send another landing party).

### Two colonies grown into each other (29 December 2026, VIT-676Y9)

Colonies whose land joins into one patch are one colony, the oldest's: `lndGeo` gives it all the hexes, and with them the
type's bonus, the upkeep, the city and the slot. The younger ones hold nothing of their own (`lost`, and `into` the
oldest). A Garrison among them keeps its troops: `lndTroops(G,c,now)` names the colony whose troops stand on a hex, and
the army attacks from all of the joined land, whichever landed first. An attack from there is as weak as the Garrison's
own voyage makes it.

The oldest colony pays for those troops: on top of its own food and goods, a Garrison's iron and oil for every hex of the
joined land, over the Garrison's own voyage (`K.gar`, `lndUpkeepOf`). That is as much as if the Garrison had landed first.
A Dominion halves it, as it halves all its upkeep, and once the land is part of the homeland nobody pays. Several
Garrisons on one patch are paid for once. The troops go home when the Garrison's type is changed (`lndStays`: the one
change a colony without land of its own may still make, at the price of its type, once a week); it cannot be made a
Garrison again while the land stays joined.

Before two colonies join, `lndSourceCol` looks for the nearest colony within four hexes that the army attacks from, and
only then for the nearest of any kind. A Settlement that lies nearer no longer keeps the army from a hex that a Garrison
reaches.

## The server's copy of the game

The referee's model of the game (`functions/exile-world.js`) runs the page in a VM with a 30-second limit, and making
Cloudspine's larger map there came close to it. `tools/exile-source.mjs` now bakes Cloudspine's map into the model's
source, as the page itself loads baked maps: the model starts in about 1.6 s (9.9 s before).

## Moving the map on slow devices

While the map is dragged, pinched or zoomed it shows a **plate**: the view drawn once, with a margin round it. Before,
every frame of a drag copied the plate onto the canvas, a million pixels or more, and on a slow computer that copy and
the browser's painting of it made dragging stutter. Now (`mapPlateShow`):

- Where the canvas fills the top left of its `.map-wrap` and the map is not tilted, the plate itself is shown under
  the canvas (`canvas.map-pl`, `z-index:-1` in an isolated wrap), and each frame only changes its CSS transform. The
  canvas is cleared once, to the season badge that holds still. When the map settles, the full picture is drawn on
  the canvas and the plate is hidden (`mapPlateHide`). `will-change:transform` matters: without it the plate is
  painted again on every frame and most of the gain is lost.
- In a drag, the next plate is drawn half a margin ahead in the direction of the drag (`P.sh`), so a long swipe needs
  fewer of them. A device on which plates take more than `MAP_PL_SLOW` ms to draw gets them at 1x (`MAP_PL.slow`).
- The tooltip for the hex under the mouse is worked out at most once a frame, and not while the map moves under it.
- Label widths are measured once per font at 100px and scaled (`mapTW`): names drawn at a size that follows the zoom
  used to be measured afresh in every frame of a zoom.

Measured with the CPU slowed six times and the GPU on, three drags back and forth blocked the page for 4.6 s before
and 1.9 s after; zooming in 1.3 s before and 0.8 s after. `test/map-speed.mjs` drags the map in the page and checks
the layer.

## After the deploy

Run the front-page map job again (`jobs/stats/home-maps.mjs`), so the front page shows the new land. There is no going
back by deploying an older build once nations have saved on map version 6: the older page treats a newer map as one it
cannot read (`mapAhead`).

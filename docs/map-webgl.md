# The maps by WebGL

The land of every map is drawn by the device's graphics chip: the World map (flat or tilted), a visit, the founding map,
the provinces, the atlas and the small map; and the ground of the Moon and Mars. The 2D canvas is the fallback.

**On for everyone since 30 December 2026** (the World map's land and rivers were an admin's trial from 28 December, its names
from the 29th). Any player can put it off on their own device: World map › Map layers › **Faster map**. It is one switch for all
maps (`mapOpt('gl')`: 1 on, 0 off, 2 for the tests: also without a graphics chip).

## When the canvas draws instead

A map never waits. The canvas draws it, as it did before, in these cases, and what the switch says beside it tells which:

| Case | Beside the switch |
|:--|:--|
| the file or its program is not in yet: it is asked for 1.5 seconds after the start, in an idle moment, or when a map is opened | getting ready |
| the browser has no WebGL2, or no graphics chip behind it (`mglSoft` knows the renderers that work it out on the processor) | not possible in this browser |
| the chip is too slow: over `MGL_SLOW` (40 ms) for a frame, the best of three. Timed in an idle moment after the first picture, once more three seconds later when that was slow (a device can be busy), and again on a map half as large again (`mglTime`, `spGlTime`) | off: this device is quicker without it |
| three errors, or the drawing's context taken away more than three times; until the page is loaded again | stopped: the maps are drawn without it |
| the browser takes the context away (phones do, in the background): until it gives it back | |
| a poster or a saved picture (`drawMap` with a `P` of its own) | |

To put it off for everyone, make the default in `mglPick` 0 and deploy.

## What is drawn where

| Canvas in `.map-wrap` | What it holds |
|:--|:--|
| `.map-gl` (z -2) | the land, by WebGL (on a tilted map it is tilted with the others): the sea with its depths, water lines and shadow, terrain and peaks, the season, a map lens, the nations' colours, the relief, the hex signs, the coast, the rivers and lakes with their ice, and the national borders |
| `.map-pl` (z -1) | the plate: the picture moved about during a drag. With WebGL on: only what lies over the land, on nothing |
| `.map-cv` | the map's own canvas. With WebGL on: bridges, the cracks in the sea ice, outlines, names, cities and marks, on nothing; while the map moves only the names, cities and sites |
| `.map-fx` | what moves: glints, surf, weather, the night (as before) |

- The drawing is `game/lazy/mapgl.js`, `game/lazy/mapnames.js` for the names, and `game/lazy/moongl.js` for the Moon and
  Mars; the last two are fetched only where the first can draw. The switch and the questions `drawMap`, `mapPlate` and
  `mapCompose` (part 0400) and `spDraw` (part 0290) ask are in `game/parts/js/2026-12-28-map-webgl.js`.
- **One WebGL canvas for all the maps of a page.** A browser allows only a few, and each costs memory. It lies under one map
  (`mglLand` returns 1); a second map gets a copy of its picture on its own canvas (2, `mglCopy`), and so does a map that never
  moves, the small one. A map the player starts to drag takes the canvas over (`mglLive`), and the map that had it is
  drawn again with a copy.
- **The kinds of map differ** in what lies on the land, and every function that depends on it is given the `kind`: no seasons in
  the provinces and the atlas (`mglSeason`), no felled woods but on the World map and a visit (`mglFells`), land won from
  the sea that is still water at the moment the atlas shows (`mglUnmade`).
- **A swipe is not stopped to draw marks.** The land is whole in every frame, so the plate with the marks may leave part
  of the view uncovered; a new one is drawn only when it covers less than `MGL_KEEP` (35%) of it. The names go on where
  the plate ends. The marks of the rest come when the map has been still for `MAP_SETTLE` (150 ms). Zooming draws a new plate at the same limits as before.

## How the land is worked out

One program runs for each pixel. It finds the hex under it and reads that hex's texel in small tables:

| Table | Bytes a hex | Holds | Written again |
|:--|:-:|:--|:--|
| ground | 4 | paint, coast edges, season colour | a new season step (every four days), reclaimed land (`mglBase`), another region, a map without seasons |
| rim | 4 | light and shade along the steps in height | reclaimed land, another region |
| cell | 4 | who holds the hex, border edges, the number of its sign | the land changes hands, a new season step |
| pal | – | every colour: paints, seasons, nations, lens | a colour, the theme or the lens changes |
| sea, rel | – | the distance to land (`sfField`), the soft relief (`rlfField`) | when those are worked out again |

A nation's number in `cell` is its place in the order the 2D map paints them, so a border two nations share gets the
same colour in both.

### The hex signs

Trees, hills, peaks, ore, fish and whales, with the season's snow and crowns: many thousands of hexes, a few dozen
different signs (77 at most in a year of the test region). `mglSignKeys` gives every hex the number of its sign, and
`mglSign` draws one of each on a sheet, with the 2D map's own functions (`mapSigns` in part 0400, `seaSigns` in part
0260). The program lays each hex's sign on it from the sheet. The sheet is drawn again for another scale, theme or
season, in 2 to 6 ms; while the map moves, one of nearly the same scale will do.

### The rivers

The rivers, the lakes and their ice are lines and triangles (`rvPieces`, `seaIcePieces`: the same pieces the 2D map
draws), put on the graphics chip once a region and once a season step. A second program draws those in view into a
picture the size of the map: one channel each for the banks, the water, the light on it and the ice. A second picture,
for the lakes, is made and drawn only where a lake is in view. The land's program then colours them, under the borders.

## The names, cities and sites

Working out where they go (which names find room, how large each city is) takes far longer than painting them, and it
was done again for every picture and every plate. `mapNames` (part 0400) is that work. With the switch on it draws once
onto a recorder, which keeps every stroke: a **tape**.

- **At rest nothing looks different.** The names are on the map's own canvas, under the marks that come after them. The
  picture a swipe ends with is played from the tape when the tape holds that place; the marks after the names find the
  room taken (`boxes`) as they would have. Every other picture works the names out and draws them as before.
- **While the map moves**, each name, city or site is a small picture on one sheet (a canvas of 2,048 by 1,024 to 4,096
  pixels), put at its place on the map's own canvas in every frame, in 0.1 to 2 ms; that canvas is empty then anyway.
  Names keep their size and stay sharp while the map zooms in, and shrink with it when it zooms out; cities grow with
  it. The plate under them is made without names (`P.nm`), which takes about a third less time.
- **In an idle moment** after a full picture a tape is made that reaches 0.85 of a view beyond it on every side
  (`ahead`), and in the next idle moment its pictures are laid on the sheet. Then the plate is made. A swipe that goes
  further keeps these names until less than `MGL_KEEP` of the view has them, like the plate.

**When a tape may be used again.** Only when nothing but the view has changed: a movement marks the pictures it asks for
(`cv._mv`), and whatever else asks for one is counted (`cv._chg`, in `schedule`). A picture that a movement ends with
and nothing else asked for may use the tape; any other picture throws it away. A tape also goes after five minutes, and
for another kind of map, scale, theme, screen density, world or set of hidden holders.

If the file is not in or fails three times, `mapNames` draws on the canvas and on the plate as before. The land by WebGL
goes on without it, and it is not used without the land.

**Why not by WebGL.** That was built first, on a second WebGL canvas over the map. In full screen its swipes were less even
than before (19 of 216 frames longer than 40 ms, against 9 of 264 without it and 8 of 226 this way): not for the drawing, which
took 0.1 ms, but because the browser had one more canvas the size of the screen to lay over the others in every frame.
**A full-screen canvas is not free**, also an empty one: keep that in mind for the other marks.

## When you change what the names show

`mapNames` and all it calls (`drawCities`, `drawSites`, `mfxCaps`) draw on the canvas **or on the recorder**:

- The recorder knows the 2D commands used today. `clip`, `setTransform`, gradients made on it and paths begun under
  another transform stop it with an error, and the names are then drawn as before, without the gain. Add the command to
  `Rec` in `mapnames.js` when a new mark needs one.
- What is drawn may depend on the hexes' places, the scale, the size of the picture and the state of the game, but not
  on where the view is: the same tape serves other views.
- A mark of more than 2,046 pixels of the screen across has no room on the sheet, and is left out while the map moves.

## When you change how the land looks

The numbers (depths, alphas, snow lines, peak faces) are lent by the game to the program, so changing one of those
constants changes both. **A new rule must be written twice**: in the 2D code, and in `mapgl.js`. That goes for:

- what `drawMap` paints before the `land` layers, and the coast and the borders;
- `terrainBitmap` and `terrainTile`, `sfUnder` and `sfOver`, `rlfFacets`, `rlfShade` and `rlfVec`, `seaPaint`, `seaCap`;
- `rvDraw` and `seaRivers`: the order of the colours and what is drawn over what. Where the rivers run, how wide they are
  and at which zoom something shows (`rvPieces`, `rvLook`, `rvTier`, `seaIcePieces`, `seaLakeIce`) is shared;
- **a layer of the stage `terrain`, on any map.** It is painted under the nations' colours, where the 2D canvas can
  no longer reach. Its first lines must leave when `M.gl` is set, and `mapgl.js` must draw it. `test/map-webgl.test.mjs`
  fails on a layer that does not mention `M.gl`. Only the layers of the posters (`PST.run`) need not.

**A hex sign needs nothing twice, but a number of its own.** A new sign, or one that changes with something new (the
terrain, the season, a law), belongs in `mapSigns` or `seaSigns`, and what it depends on in `mglSignKeys`: two hexes
with the same number get the same picture. What the season lays on a mark goes with the mark: no snow or crowns on a
felled wood (`treeFelled`), none at all on the flat map of Settings › Accessibility, nor caps on its peaks. The browser test compares what is drawn for hexes with the same number. A
sign must stay within its hex (`SG_W` by `SG_H`), and there is room for 255 numbers.

Layers of the other stages need nothing: they are drawn on the see-through canvas as before. Two things differ: they lie
over the national borders, also those of the stage `land`, which the 2D map draws under them; and the ice on the rivers
lies under the bridges and the provinces' borders, where the 2D map paints it over them.

## The Moon and Mars

`game/lazy/moongl.js` is a program of its own on a canvas of its own, with the same questions as `mapgl.js` (`start`, `ready`,
`why`, `draw`, `at`, `time`, `stop`, `hide`). `spDraw` asks `spGl` first: 1, the ground lies under the canvas; 2, it is to be
copied; 0, the canvas draws it. The stars, the lunar night, buildings, landmarks, names and the selection stay on the 2D
canvas over it. These maps draw every frame of a drag afresh either way, so they have no plate.

The canvas paints each tile in view as a shape: from close by hundreds, further out tens of thousands. There it shows ready-made
pictures instead, which are a little blurred, and making those is what took 80 to 320 ms in full screen. The program looks up
the tile under each pixel, in four tables of one texel a tile:

| Table | Holds | Written again |
|:--|:--|:--|
| colours | the overview the canvas uses too (`spOv`), with its smaller versions for the far view | as the ground is worked out, piece by piece; the theme; Mars turning green |
| kinds | the kind of ground + 1, for the dots, hatching, craterlets, mountains and ice; 0: not worked out yet | as above |
| holders | the colony's colour, and which edges are borders, on both sides | a colony lands, grows or moves |
| far holders | the same for the far view (`spOw`) | as above |

- The ground is worked out in pieces of 32 by 32 tiles, those in the middle of the view first, by `spIdleStep` (part 0290)
  alone: `SP_IDLE_MS` (7 ms) of a frame, 3 while the map moves. The rough preview's colours show until then, and the map is
  drawn again for new pieces at most every 80 ms. `draw` makes none itself.
- Rilles and riverbeds are strips, craters and volcanoes are rings, put on the chip once for each body.
- **The look is written twice**: `spTexture`, `spLines`, `spCraterRims`, `spGlyphs` and the colours in `spPaintCells` (part 0290) have
  their like in the programs. Change both; `test/moon-map.mjs` compares the colours at five zooms.

**Full screen** (⛶ on the map, `S.mapFs` with kind `space`, part 0540) works as on the other maps: the panel floats beside the
map, below 960 pixels the bar at the foot says what is selected, and the wheel zooms without Ctrl. A Moon seen whole opens
filling the screen, on the player's own colony (`spFsFill`), as it would be a narrow band on a phone held upright, and it is
whole again afterwards. The asteroid belt has no full screen: it is a drawing of its own (`.bt-cv`).

## Kept smooth

What stops a map is seldom its own drawing. On 30 December 2026 most of what a player felt on a laptop came from around it:

- **The Space page was drawn again at every save of any nation, anywhere**, every two seconds on a busy evening. `spnDue` (part
  `2026-12-22-map-saves.js`) draws it only when the records say something else of the Moon, Mars or the belt (`SPNW_SEEN`; what
  follows from the clock, `SPNW_RUN`, waits a minute). A new field of a nation that the Space page shows belongs in that list.
- **Everything waits while a map moves**, the Moon included: page draws (`mapBusy`), other nations' saves, and every
  `setInterval` of the game of five seconds or slower, five seconds at most (`clkStill`; the game has a `setInterval` of its own).
  What waited runs one after the other. A canvas that moves sets `_mm.at`, on the Moon by `spMoved`.
- **The Daily Dispatch** behind the bell and the map's news pins is a minute old at most (`dspLate`); it was made again at every
  save of any nation. Whoever reads the paper gets it as it is.
- **A hover** works out once a frame what is under the mouse, in a pass whose answers serve the next one too (`passKept`); the
  tooltip is laid out only when its words change (`mapShowTip`), and the Moon's outline is a small canvas that is moved
  (`spHover`), so the map is not drawn for it.
- **Names on the Moon** are ready pictures while it moves (`put` in `moongl.js`) and real text at rest, as on the World map.
- **A zoom's new names come after its new plate**, worked out in one frame and laid on their sheet in the next (`mglNmLate`); those
  that were up stay until then, and the marks keep clear of them (`room`). In one frame it was a stop of 35 to 66 ms.
- **The land's detail goes by the speed of the map** (`quick` in `mapgl.js`): 2 times the screen's pixels at rest, 1.4 times in a
  slow drag, and pixel for pixel over 500 CSS pixels a second (for a zoom: at the side of the map), until it is under 250 again.
  A map held still is drawn in full 150 ms later, so the coarser land is never one to look at. The sheet of signs does not follow.
- **Lookups that every nation or place asks for are made once a picture**: a capital's population (`popOf` in `dcCities`; sorting a
  hundred nations asked 4,900 times, over all turns of the globe on screen) and the discoveries (`xpSeen(si, n, R)`).
- **The chip is timed by a fence** (`mglProbe`), which nobody waits for. Reading a pixel back held the page for up to 50 ms.

Before and after, in turns, on a laptop with Intel graphics and 80 nations: the World map under a moving mouse went from 31 to 44
pictures a second to 83 to 87, and the longest stop in a zoom from 170 to 347 ms to 91 to 152 ms; the Moon under a moving mouse
from 81 to 91% of a processor core to 57 to 58%. Opening a map still has stops of 0.2 to 0.5 seconds, most of them the page itself.

### The first opening of the World map (30 December 2026)

The first time after the page was loaded, the button that opened the map did nothing for over a second. Most of that was not the map:

- **The pictures of the key** (109 of them, in a fold within a fold) were made at every first opening and read back from the graphics
  chip, half a second together. They are made when the key is seen (`dcLegImg`), and drawn by the processor, as they are read back at
  once (`willReadFrequently`). A new picture in the key goes through `dcLegImg` too.
- **Every nation's divisions** were worked out for the first picture. They are made in idle moments after the page has come in
  (`prvAheadStep`), and `prvState` takes over those that still fit. The search for sea links behind them (`seaLinks`) goes no further
  than `SEA_NEAR` for a nation whose land is in one piece, as nothing further out can count, and marks hexes in a list, not in Sets.
- **The map was drawn twice**, as its height was set after the first drawing. `mprSize` now runs before it.
- **The land comes first.** Everything else is worked out for the first time then, a third of a second on a PC. The first map of a visit
  therefore shows its page and its land (`MAP_AFTER.main`), and the borders, marks and names in the next frame. Later maps, and maps
  without WebGL, are whole in their first frame, so that no map flickers or shows empty.
- **A map opened before WebGL is ready waits for it**, with the sea in its place, two seconds at most (`mapAwait`). A slow device worked
  the whole picture out for the canvas, and drew it again by WebGL a moment later. A page loaded on the World map itself asks for the
  drawing as the game starts, so that it seldom has to wait.

### Levels of detail: which pay, and which do not (30 December 2026)

The levels there were: cities as dots, plain and full drawings (`band` in `dcCities`), rivers by size (`rvTier`), signs from 13, 19
and 24 pixels a hex (`SG_AT`), the relief soft or crisp (`RLF_VEC`), the Moon's texture, craters and marks. Added: the land by the
speed of the map (`quick`). A frame of the land takes the chip 9 to 12 ms at 1.4 times the pixels and 5 to 8 ms at one for one (1,920
by 925); in a window of 2,560 by 1,300 the middle frame of a drag went from 22 to 27 ms to 19 to 22 ms, and that of a zoom from 23 to 26 ms
to 19 to 22 ms (three rounds, in turns). In a window of 1,536 by 740 a drag kept up with the mouse before as well. Tried and left out, as they won nothing:

- **Towns as small dots far out**: 1 to 2 of 19 ms when the names are worked out, nothing in a frame. It is a matter of looks only.
- **City drawings and the sheet of signs reused at another size during a zoom**: 560 frames of the same zoom took 1.9 to 3.0 seconds
  before and 2.0 to 3.1 after. A city's drawing takes 0.3 ms, and most are made while the map rests.
- **Fewer marks on a plate**: some 120 layers of at most 1 to 5 ms each; no single one is worth leaving out.

## The seam on the canvas map

The globe goes on past the end of the map, so a view near it shows two turns or more. WebGL draws them in one go; the canvas map
(`drawMap`, part 0400) draws them one after the other, the one nearest the middle first. Until 30 December 2026 a turn was drawn whole,
ground and names, before the next, and the last tile of the ready-drawn land goes on 231 map units past the end: a strip of sea lay
over the coast and the names of the turn beside it, at zooms of about 6 to 18. Now:

- `mapGround` draws the ground of every turn first (the zoomed-out picture, the tiles, or the hexes one by one), each between its own
  ends, at whole pixels. Whatever is drawn over the ground comes after all of them. A new layer of the ground belongs in `mapGround`.
- Every second row lies half a hex to the right, so a turn has half a hex of room at its start that belongs to the last column. The
  pictures of the ground hold those hexes too (`seamCells`). No region has land on both sides of the seam, but a player
  may build an island across it.

## What was measured

On 29 December, on a PC with Intel graphics, 60 nations, one browser window of 1440 by 860; the same swipe on the
canvas and by WebGL in turns. The longest stop is what a player feels as a jerk.

| Map | Longest stop in a swipe, canvas | WebGL |
|:--|--:|--:|
| a visit | 100 ms | 28 ms |
| the founding map | 67 ms | 39 ms |
| the provinces | 78 ms | 22 ms |
| the atlas | 83 ms | 22 ms |
| the World map, tilted | 117 ms | 28 ms |
| the Moon | 39 ms | 28 ms |

The full-screen Moon (1920 by 1080): 48 to 322 ms a frame on the canvas, depending on the zoom, and 26 to 39 ms by WebGL. The
colours differ by 1 to 2 of 255 on average. Chrome and Firefox were tried; **no iPhone and no Safari**.

## Tests

- `test/map-webgl.test.mjs` (quick): the switch, when the canvas draws, which map has the canvas, the wiring, the tables, the numbers and the sheet of the signs, the
  pieces of the rivers and their ice.
- `test/map-names.test.mjs` (quick): the recorder against a plain canvas, when a tape is used again, the sheet, the
  places in a movement, the context lost, and the way back to the 2D map.
- `test/map-seam.test.mjs` (quick): the turns of the globe on the canvas map, their ends and the hexes across the seam.
- `test/moon-webgl.test.mjs` (quick): the same for the Moon and Mars, and the way in and out of full screen.
- `test/map-smooth.test.mjs` (quick): the kept answers and the tooltip of a hover, the portions of the Moon's ground, its stars and
  names. The clocks that wait and the Space page are in `test/map-saves.test.mjs`.
- `test/moon-map.mjs` (browser, `npm run test:moon-map`): the Moon in full screen on a desktop and a phone, the ground against the
  canvas's, a colony that grows, and a device without a chip.
- `test/map-webgl.mjs` (browser, `npm run test:map-webgl`): on by default and the canvas without a chip, put off, the land against the 2D map's on every kind of map, the rivers
  and signs in the same places as there, now and in a hard winter, the names against the same ones on a 2D canvas, a swipe and the names it ends with, the
  context lost and given back, tilt,
  leaving the page. The test browser works WebGL out on the processor, which the game refuses, so the test sets the
  switch to 2 (`statehood.mapopt.gl`).

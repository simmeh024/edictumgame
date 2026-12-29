# The World map's land by WebGL (a trial)

Since 28 December 2026 the land of the World map can be drawn by the graphics chip instead of the 2D canvas, since
29 December with its rivers and the small signs on the hexes. It is **off
for everyone**, behind a switch only an admin sees: World map › Map layers › **Faster map (trial)**. The switch is kept
on the device, so it is set once on each phone or computer. Whoever has it on can always put it off, admin or not.

## What is drawn where

| Canvas in `.map-wrap` | What it holds |
|:--|:--|
| `.map-gl` (z -2) | the land, by WebGL: the sea with its depths, water lines and shadow, terrain and peaks, the season, a map lens, the nations' colours, the relief, the hex signs, the coast, the rivers and lakes with their ice, and the national borders |
| `.map-pl` (z -1) | the plate: the picture moved about during a drag. With WebGL on: only what lies over the land, on nothing |
| `.map-cv` | the map's own canvas. With WebGL on: bridges, the cracks in the sea ice, outlines, names, cities and marks, on nothing |
| `.map-fx` | what moves: glints, surf, weather, the night (as before) |

- The drawing is `game/lazy/mapgl.js`, fetched only where the switch is on. The switch and the questions `drawMap`,
  `mapPlate` and `mapCompose` (part 0400) ask are in `game/parts/js/2026-12-28-map-webgl.js`.
- **The 2D drawing stays**, for every other map (small, founding, visit, provinces, atlas), a tilted map, the poster and
  saved pictures. The World map uses it too until the file and its program are in, in a browser without WebGL2 or
  without a graphics chip, when the browser takes the drawing's context away (phones do, in the background), and after
  three errors. The map then draws itself again the old way; nothing is to be done.
- **A swipe is not stopped to draw names.** The land is whole in every frame, so the plate with the names may leave part
  of the view uncovered; a new one is drawn only when it covers less than `MGL_KEEP` (35%) of it. The names and marks of
  the rest come when the map has been still for `MAP_SETTLE` (150 ms). Zooming draws a new plate at the same limits as before.

## How the land is worked out

One program runs for each pixel. It finds the hex under it and reads that hex's texel in small tables:

| Table | Bytes a hex | Holds | Written again |
|:--|:-:|:--|:--|
| ground | 4 | paint, coast edges, season colour | a new season step (every four days), reclaimed land, another region |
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

## When you change how the land looks

The numbers (depths, alphas, snow lines, peak faces) are lent by the game to the program, so changing one of those
constants changes both. **A new rule must be written twice**: in the 2D code, and in `mapgl.js`. That goes for:

- what `drawMap` paints before the `land` layers, and the coast and the borders;
- `terrainBitmap` and `terrainTile`, `sfUnder` and `sfOver`, `rlfFacets`, `rlfShade` and `rlfVec`, `seaPaint`, `seaCap`;
- `rvDraw` and `seaRivers`: the order of the colours and what is drawn over what. Where the rivers run, how wide they are
  and at which zoom something shows (`rvPieces`, `rvLook`, `rvTier`, `seaIcePieces`, `seaLakeIce`) is shared;
- **a layer of the stage `terrain` on the `main` map.** It is painted under the nations' colours, where the 2D canvas can
  no longer reach. Its first lines must leave when `M.gl` is set, and `mapgl.js` must draw it. `test/map-webgl.test.mjs`
  fails on a layer that does not mention `M.gl`.

**A hex sign needs nothing twice, but a number of its own.** A new sign, or one that changes with something new (the
terrain, the season, a law), belongs in `mapSigns` or `seaSigns`, and what it depends on in `mglSignKeys`: two hexes
with the same number get the same picture. What the season lays on a mark goes with the mark: no snow or crowns on a
felled wood (`treeFelled`), none at all on the flat map of Settings › Accessibility, nor caps on its peaks. The browser test compares what is drawn for hexes with the same number. A
sign must stay within its hex (`SG_W` by `SG_H`), and there is room for 255 numbers.

Layers of the other stages need nothing: they are drawn on the see-through canvas as before. Two things differ: they lie
over the national borders, also those of the stage `land`, which the 2D map draws under them; and the ice on the rivers
lies under the bridges and the provinces' borders, where the 2D map paints it over them.

## Tests

- `test/map-webgl.test.mjs` (quick): the switch, the wiring, the tables, the numbers and the sheet of the signs, the
  pieces of the rivers and their ice.
- `test/map-webgl.mjs` (browser, `npm run test:map-webgl`): off by default, the land against the 2D map's, the rivers
  and signs in the same places as there, now and in a hard winter, a swipe, the context lost and given back, tilt,
  leaving the page. The test browser works WebGL out on the processor, which the game refuses, so the test sets the
  switch to 2 (`statehood.mapopt.gl`).

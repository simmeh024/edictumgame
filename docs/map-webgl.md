# The World map's land by WebGL (a trial)

Since 28 December 2026 the land of the World map can be drawn by the graphics chip instead of the 2D canvas. It is **off
for everyone**, behind a switch only an admin sees: World map › Map layers › **Faster map (trial)**. The switch is kept
on the device, so it is set once on each phone or computer. Whoever has it on can always put it off, admin or not.

## What is drawn where

| Canvas in `.map-wrap` | What it holds |
|:--|:--|
| `.map-gl` (z -2) | the land, by WebGL: the sea with its depths, water lines and shadow, terrain and peaks, the season, a map lens, the nations' colours, the relief, the coast and the national borders |
| `.map-pl` (z -1) | the plate: the picture moved about during a drag. With WebGL on: only what lies over the land, on nothing |
| `.map-cv` | the map's own canvas. With WebGL on: rivers, signs, outlines, names, cities and marks, on nothing |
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
| cell | 4 | who holds the hex, border edges | the land changes hands |
| pal | – | every colour: paints, seasons, nations, lens | a colour, the theme or the lens changes |
| sea, rel | – | the distance to land (`sfField`), the soft relief (`rlfField`) | when those are worked out again |

A nation's number in `cell` is its place in the order the 2D map paints them, so a border two nations share gets the
same colour in both.

## When you change how the land looks

The numbers (depths, alphas, snow lines, peak faces) are lent by the game to the program, so changing one of those
constants changes both. **A new rule must be written twice**: in the 2D code, and in `mapgl.js`. That goes for:

- what `drawMap` paints before the `land` layers, and the coast and the borders;
- `terrainBitmap` and `terrainTile`, `sfUnder` and `sfOver`, `rlfFacets`, `rlfShade` and `rlfVec`, `seaPaint`, `seaCap`;
- **a layer of the stage `terrain` on the `main` map.** It is painted under the nations' colours, where the 2D canvas can
  no longer reach. Its first lines must leave when `M.gl` is set, and `mapgl.js` must draw it. `test/map-webgl.test.mjs`
  fails on a layer that does not mention `M.gl`.

Layers of the other stages need nothing: they are drawn on the see-through canvas as before. One thing differs: they lie
over the national borders, also those of the stage `land`, which the 2D map draws under them.

## Tests

- `test/map-webgl.test.mjs` (quick): the switch, the wiring, the tables.
- `test/map-webgl.mjs` (browser, `npm run test:map-webgl`): off by default, the land against the 2D map's, a swipe, the
  context lost and given back, tilt, leaving the page. The test browser works WebGL out on the processor, which the game
  refuses, so the test sets the switch to 2 (`statehood.mapopt.gl`).

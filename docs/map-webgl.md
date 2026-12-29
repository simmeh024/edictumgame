# The World map by WebGL (a trial)

Since 28 December 2026 the land of the World map can be drawn by the graphics chip instead of the 2D canvas, since
29 December with its rivers and the small signs on the hexes; and while the map moves, the names, cities and sites
over it are painted from ready pictures. It is **off for everyone**, behind a switch only an admin sees: World map › Map layers › **Faster map (trial)**. The switch is kept
on the device, so it is set once on each phone or computer. Whoever has it on can always put it off, admin or not.

## What is drawn where

| Canvas in `.map-wrap` | What it holds |
|:--|:--|
| `.map-gl` (z -2) | the land, by WebGL: the sea with its depths, water lines and shadow, terrain and peaks, the season, a map lens, the nations' colours, the relief, the hex signs, the coast, the rivers and lakes with their ice, and the national borders |
| `.map-pl` (z -1) | the plate: the picture moved about during a drag. With WebGL on: only what lies over the land, on nothing |
| `.map-cv` | the map's own canvas. With WebGL on: bridges, the cracks in the sea ice, outlines, names, cities and marks, on nothing; while the map moves only the names, cities and sites |
| `.map-fx` | what moves: glints, surf, weather, the night (as before) |

- The drawing is `game/lazy/mapgl.js`, and `game/lazy/mapnames.js` for the names, fetched only where the switch is on. The switch and the questions `drawMap`,
  `mapPlate` and `mapCompose` (part 0400) ask are in `game/parts/js/2026-12-28-map-webgl.js`.
- **The 2D drawing stays**, for every other map (small, founding, visit, provinces, atlas), a tilted map, the poster and
  saved pictures. The World map uses it too until the file and its program are in, in a browser without WebGL2 or
  without a graphics chip, when the browser takes the drawing's context away (phones do, in the background), and after
  three errors. The map then draws itself again the old way; nothing is to be done.
- **A swipe is not stopped to draw marks.** The land is whole in every frame, so the plate with the marks may leave part
  of the view uncovered; a new one is drawn only when it covers less than `MGL_KEEP` (35%) of it. The names go on where
  the plate ends. The marks of the rest come when the map has been still for `MAP_SETTLE` (150 ms). Zooming draws a new plate at the same limits as before.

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
for another scale, theme, screen density, world or set of hidden holders.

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
- `test/map-names.test.mjs` (quick): the recorder against a plain canvas, when a tape is used again, the sheet, the
  places in a movement, the context lost, and the way back to the 2D map.
- `test/map-webgl.mjs` (browser, `npm run test:map-webgl`): off by default, the land against the 2D map's, the rivers
  and signs in the same places as there, now and in a hard winter, the names against the same ones on a 2D canvas, a swipe and the names it ends with, the
  context lost and given back, tilt,
  leaving the page. The test browser works WebGL out on the processor, which the game refuses, so the test sets the
  switch to 2 (`statehood.mapopt.gl`).

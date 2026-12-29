# One set of emblems for the Arms Studio and the Airline Studio

29 December 2026. The owner asked to "use the shield icons" for the airline's logo, to "add the other icons to the shield
designer" and to "add categories to help players navigate better".

Code: `game/parts/js/2026-12-29-shared-emblems.js` (the table, the kinds, the late drawings), `2026-12-17-arms-studio-tools.js`
(the Arms Studio's search, kinds and headings), `game/lazy/airlogo.js` (the airline's drawings, and `charge`, which draws an
emblem as a charge), `game/lazy/airstudio.js` (the Airline Studio's Emblem tab). Tests: `test/shared-emblems.test.mjs`,
`test/arms-studio-tools.test.mjs`; in a browser `test/airline-studio.mjs` and `test/arms-studio-tools.mjs`.

## On the shield

59 free charges came to the Arms Studio: 31 of the airline's emblems (`c-al-…`) and 28 region symbols (`c-rs-…`). `SEM` lists them with their
name, kind and blazon. They work wherever a charge does: singly or up to eight, in chief, semé, on a canton, in the crest.

- **Only new subjects.** An airline emblem or region symbol whose subject is a charge already (owl, stag, crown, seahorse,
  tulip and so on) is left out. Many of those are earned or sold, and a free one would take their worth away.
- **Not met by a loop.** They are in `UNLOCKS` with `enumerable:false`, as a Shop piece nobody holds is. Provinces, cities and
  alliances without arms of their own are dealt a free charge by its place in the list, so a longer list would change
  arms that players know. `semCharges()` gives a Studio every charge, these included.
- **Known at once, drawn later.** The table is in the game's own file, because a charge the game does not know as it reads a
  record is dropped from the arms, and the next save would lose it. The drawings are in lazy files. Until they are in, the
  charge is left out (`<g data-sem="">`), a flag on the map waits (`semPending`), and `semFresh` then empties the pictures
  kept without it and draws the page again.

## On the airline

The Airline Studio offers its own drawings, the region symbols, and every charge the nation holds: the free ones and those
it has earned or bought. The logo keeps the charge's name (`lg.m`, `c-lion`), never a drawing. It is shown only while the nation
holds it (`czHolds`, asked by `markOf`); otherwise its initials stand in, and nothing is dropped from the record.

## The kinds

Both Studios sort by `AS_KD`: Birds and wings, Animals, Legends, Plants, Sky, Sea, Travel, Places, Tools and arms, Honours,
Shapes, Things. A row of buttons shows one kind, the search reads the name, the blazon's words and the kind (garb finds the
wheat sheaf), and each kind's name stands over its emblems with how many there are. In the Arms Studio the lists to choose a
charge from (semé, the canton, the crest) are grouped the same way. What the nation holds comes before what is locked.

## Adding one

- A new **charge**: give it a kind in `AS_KIND`. Without one it is among the Things.
- A new **airline emblem or region symbol**: give it a kind in `SEM_KIND`. If no charge has its subject, add it to `SEM` too, and
  it is on the shield. The test says which are missing.
- Never rename a key: records keep it.

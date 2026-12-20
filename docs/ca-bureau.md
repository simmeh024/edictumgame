# The Design Bureau

Operation Citadel Ares, part 1c (#812; ideas 63 and 494 in the private design document). Code:
`game/parts/js/2026-12-20-ca-bureau.js` (the stub in the game), `game/lazy/cabureau.js` (the page) and
`game/lazy/cabureaucore.js` (its catalogue, generated).

The Design Bureau is a page of its own, where a nation's engineers draw the army's equipment: one design office for each
branch. This part opens two, the **Tank Design Office** and the **Small Arms Design Office**. The Artillery Design Office
comes with #874, and the ship and warplane offices later.

## The page

`#designbureau` opens the first office and `#designbureau/arms` the Small Arms Design Office. The offices are tabs, the
tanks first, and the address follows the tab. In the menu, the page sits after the Research Lab, in Your nation.

Each office is laid out like the Research Lab:

- **The head.** One large drawing of the model chosen, its name and mark, and what the nation holds of it. Under the
  drawing is the design's progress: the levels bought, out of 30, and the mark, out of Mk 31.
- **Models.** The office's models of tiers I to III, from `functions/ca-models.json`. Each card shows its role and what
  the nation holds: a blueprint at Mk 1, its own design at its mark, or *Not designed yet*. A card opens that model in
  the head. Each office remembers its own choice while the page is open.
- **Design phases.** The office's five phases and the finale (idea 65): for tanks Chassis, Tracks and wheels, Engine,
  Armoured hull, and Turret, cannon and crew, then the Rollout; for small arms Barrel, Action, Stock, Sight and
  Magazine, then the Test firing. A model the nation holds has every phase done.
- **Sections.** The five combat sections and self-defence (idea 67), each with what it improves and its level as five
  pips, from *as drawn* to gold: grey, green, blue, purple, gold. The pips are counted as well as coloured, and each row
  says its level in words.

The phases, their finale and the sections are named once, in the catalogue (`functions/ca-models.json`: `phases`,
`finale`, `sections` per office and `selfDefence` for every design). `modelsCheck` refuses an office with five phases
missing, a section without its name or aim, or one of the three without the others. An office without them (artillery,
for now) cannot be opened by the Bureau (`DRAWN_OFFICES`).

The page only shows. It writes nothing and sends no op.

## What the nation holds

The nation's design records, `caForces/{uid}/des/{model}` (`docs/ca-designs.md`), are followed while the page is open
(listener `ca.designs`, at most 300 records, one read each) and dropped when the player leaves it. A tier I model the
nation has no record of reads as its blueprint at Mk 1, as the server reads it (`BLUEPRINTS`). A record that is not that
model's, or has no six levels and a mark, is passed over, and the blueprint shows instead. Until the records arrive, the
head says *Reading your designs…*; if they cannot be read, it says so.

## Two lazy pages

The page costs `game.js` only its stub: the menu entry, the address, following the records and the clicks
(`docs/game-source.md` › Lazy pages). The rest is fetched the first time the page is opened:

- `game/lazy/cabureaucore.js`, the catalogue: the offices the Bureau opens, their models, phases and sections, the
  numbers of the design records (`SECTIONS`, `LEVELS`, `MARK_MAX`) and the tier I blueprints. It is written from the
  server's own `functions/ca-models.json` and `functions/ca-designs.js` by `node tools/ca-bureau-lazy.mjs`. Never edit it
  by hand: `test/ca-bureau.test.mjs` fails while it is not current.
- `game/lazy/cabureau.js`, the page, with its own styles.

## Dark

The menu shows the page, the address opens it and the records are read only where Citadel Ares 1 is on
(`caHere('ca1')`): the Forbidden Reach while the switch is off. In a real region `#designbureau` opens the nation's
page, the menu has no new entry, and neither lazy page is fetched (the suite ca-dark checks this). An observer and the
player view never have the page.

## For later parts

`game/lazy/cabureau.js` marks where each comes in:

- **#814, the five design phases:** `phaseOf` (how far a model's build is, and the phase under way) and `phaseAct` (the
  button that starts or pays the next phase). The build's state joins `CDB` in the stub, followed beside the records.
- **#815, section upgrades:** `sectionAct`, the button on each section's row.
- **#817 and #818, the drawings from kits of parts:** `drawing`. Until then each office has one drawing, its parts in the
  order of the phases; a part not yet drawn is dashed.

French and Spanish text come with #823.

## Tests

- `test/ca-bureau.test.mjs` (in `npm run test:fx`): the catalogue, the generated file, the page with blueprints, records
  and models not designed yet, the tabs by keyboard, and the stub in a real region and in the Reach.
- `test/ca-bureau-e2e.mjs` (`npm run test:ca-bureau`): an admin's own test nation in the Forbidden Reach opens the page
  from the menu and both offices, the address of each, a design record shown as it arrives, and the page at phone width.
- `test/ca-dark-e2e.mjs`: a nation of a real region has no menu entry, `#designbureau` opens its nation's page, and
  nothing of the Bureau is read or fetched.

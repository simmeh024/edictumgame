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

- **The head.** One large drawing of the model chosen, its name and mark, and what the nation holds of it: a blueprint
  whose parts are drawn in phase by phase, then the model painted, changed by every upgrade (`docs/ca-kits.md`). Under the
  drawing is the design's progress: the levels bought, out of 30, and the mark, out of Mk 31.
- **Models.** The office's models of tiers I to III, from `functions/ca-models.json`. Each card shows its role and what
  the nation holds: a blueprint at Mk 1, its own design at its mark, or *Not designed yet*. A card opens that model in
  the head. Each office remembers its own choice while the page is open.
- **Design phases.** The office's five phases and the finale (idea 65): for tanks Chassis, Tracks and wheels, Engine,
  Armoured hull, and Turret, cannon and crew, then the Rollout; for small arms Barrel, Action, Stock, Sight and
  Magazine, then the Test firing. A model the nation holds has every phase done. Any other is built here, phase by
  phase (#814, `docs/ca-phases.md`): the stage under the phases offers the next one with its price and its time, shows
  the phase under way and its time left, and once all five are done, the finale's name.
- **Sections.** The five combat sections and self-defence (idea 67), each with what it improves and its level as five
  pips, from *as drawn* to gold: grey, green, blue, purple, gold. The pips are counted as well as coloured, and each row
  says its level in words. Above the sections of a model the nation holds, the page says what the next level costs and
  which mark it makes, and each section has a button that upgrades it at once (#815, `docs/ca-sections.md`).

The phases, their finale and the sections are named once, in the catalogue (`functions/ca-models.json`: `phases`,
`finale`, `sections` per office and `selfDefence` for every design; `defence` names what an office's five levels of
self-defence fit). `modelsCheck` refuses an office with five phases
missing, a section without its name or aim, or one of the three without the others. An office without them (artillery,
for now) cannot be opened by the Bureau (`DRAWN_OFFICES`).

The page sends three ops. Two are for the design phases (`docs/ca-phases.md`): `caPhase`, after it set the phase's price
aside in the saved record (`n.cde`), and `caPhaseFin`, the finale with the model's name. The third is `caSection`, a
section upgrade (`docs/ca-sections.md`), its price set aside the same way. A model named at its finale
shows its name, with the catalogue's beneath it.

## What the nation holds

The nation's design records, `caForces/{uid}/des/{model}` (`docs/ca-designs.md`), are followed while the page is open
(listener `ca.designs`, at most 300 records, one read each) and dropped when the player leaves it. A tier I model the
nation has no record of reads as its blueprint at Mk 1, as the server reads it (`BLUEPRINTS`). A record that is not that
model's, or has no six levels and a mark, is passed over, and the blueprint shows instead. Until the records arrive, the
head says *Reading your designs…*; if they cannot be read, it says so.

Beside them, the nation's builds of new models, `caForces/{uid}/dph/{model}` (listener `ca.design-builds`, at most 300,
one read each), are followed and dropped the same way. A payment that the builds or the design records show spent is let go
from the saved record (`settle`).

## Three lazy pages

The page costs `game.js` only its stub: the menu entry, the address, following the records and the clicks
(`docs/game-source.md` › Lazy pages). The rest is fetched the first time the page is opened:

- `game/lazy/cabureaucore.js`, the catalogue: the offices the Bureau opens, their models, phases and sections, the
  numbers of the design records (`SECTIONS`, `LEVELS`, `MARK_MAX`), the tier I blueprints, and the rules of the design
  phases and of the section upgrades. It is written from the server's own `functions/ca-models.json`,
  `functions/ca-designs.js`, `functions/ca-phase-core.js` and `functions/ca-section-core.js` by
  `node tools/ca-bureau-lazy.mjs`. Never edit it by hand: `test/ca-bureau.test.mjs`, `test/ca-phases.test.mjs` and
  `test/ca-sections.test.mjs` fail while it is not current.
- `game/lazy/cabureau.js`, the page, with its own styles.
- `game/lazy/cakit.js`, the kits of parts the models are drawn from (`docs/ca-kits.md`). The page does not wait for them:
  until they arrive the sheet is empty.

## Dark

The menu shows the page, the address opens it and the records are read only where Citadel Ares 1 is on
(`caHere('ca1')`): the Forbidden Reach while the switch is off. In a real region `#designbureau` opens the nation's
page, the menu has no new entry, and none of the lazy pages is fetched (the suite ca-dark checks this). An observer and the
player view never have the page.

## For later parts

`game/lazy/cabureau.js` marks where each comes in:

- **#814, the five design phases:** built (`docs/ca-phases.md`). `phaseOf` says how far a model's build is, and
  `phaseAct` offers the next phase, shows the one under way, or the finale's name. The builds are `CDB.bld`.
- **#816, which tiers may be built:** `phTierWhy` in `functions/ca-phase-core.js`, which the page runs too.
- **#815, section upgrades:** built (`docs/ca-sections.md`). `upgradeHTML` says what the next level costs, `sectionAct` is
  the button on each section's row, and `upgrade` buys it.
- **#817 and #818, the drawings from kits of parts:** built (`docs/ca-kits.md`). `drawing` is the large one, `small` the
  one on a model's card, and `moved` says what changed since the last drawing.

French and Spanish text come with #823.

## Tests

- `test/ca-bureau.test.mjs` (in `npm run test:fx`): the catalogue, the generated file, the page with blueprints, records
  and models not designed yet, the tabs by keyboard, and the stub in a real region and in the Reach.
- `test/ca-bureau-e2e.mjs` (`npm run test:ca-bureau`): an admin's own test nation in the Forbidden Reach opens the page
  from the menu and both offices, the address of each, a design record shown as it arrives, and the page at phone width.
- The design phases on the page: `test/ca-phases.test.mjs` and `test/ca-phases-e2e.mjs` (`docs/ca-phases.md`); the
  section upgrades: `test/ca-sections.test.mjs` and `test/ca-sections-e2e.mjs` (`docs/ca-sections.md`).
- `test/ca-dark-e2e.mjs`: a nation of a real region has no menu entry, `#designbureau` opens its nation's page, and
  nothing of the Bureau is read or fetched.

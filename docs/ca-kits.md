# The kits of parts

Operation Citadel Ares, part 1c (#817 tanks, #818 small arms; ideas 65, 68 and 122 in the private design document). Code:
`game/lazy/cakit.js`, and its place on the Design Bureau, `game/lazy/cabureau.js` (`docs/ca-bureau.md`).

About 150 models come over the years, too many to draw one by one. Each workshop has a **kit of parts** instead: hulls,
turrets, guns and tracks for the tanks, barrels, actions, stocks, sights and magazines for the small arms. A model is a few
numbers, where its parts sit and what shape they have, and the kit's functions draw the parts, each at six levels.

## How it is drawn

A model is seen from its side, a little from the front and from above. **Every part is a solid**: its outline from the side,
drawn out into the depth, so its top and its front show too. `solid` does that for any outline, `tube`, `can` and `roll` for
round things, and a track is laid link by link (`track`). Depth runs from 0, the near side, to 1, the far one; .5 is the
middle, where the numbers of the tables stand.

- **Light** comes from the upper left. Each face takes its tone from the way it looks (`lit`), mixed into its colour by the
  stylesheet (`u1` to `u6` lighter, `d1` to `d6` darker). Round and long parts get a shade over that, one of a few gradients
  that stand once on the page (`#cak-defs`). So a material stays one colour variable, and another army's colours (#834) are a
  few variables set on its SVG.
- **Materials**: two greens in camouflage bands that run on over the deck (`camo`), chipped edges and rain streaks (`wear`),
  bolts, mud on the tracks, blued steel, brass, leather, and wood with a grain that follows the stock (`grain`). Chance comes
  from a fixed seed: a model looks the same every time.
- **Scenes** (`back`): a tank stands on a proving ground, by day in the light theme and under the moon in the dark one; a
  small arm hangs on the armoury's wall, its soldier beside it. `paper` is the blueprint's sheet.

## What is drawn

The twelve models of tiers I to III of the two offices the Bureau opens (`functions/ca-models.json`):

| Office | Tier I | Tier II | Tier III |
|---|---|---|---|
| Tanks | Landship | Cavalry tank, Infantry tank | Assault gun, Medium tank, Tank destroyer |
| Small arms | Bolt-action rifle | Submachine gun, Light machine gun | Assault rifle, Semi-automatic rifle, General-purpose machine gun |

**Phase by phase** (idea 65). While a model is designed it is a blueprint, white lines on blue: every part belongs to the
design phase that draws it, and a part still to come is dashed. The phase under way is dashed more brightly. When a phase is
done its lines are drawn in.

**Held.** Once the nation holds a model it is painted, in its scene. At the finale a tank rolls in, and a small arm fires
its test shot. The painted look has its own colours for the light theme and the dark; a blueprint is blue in both.

**Every upgrade changes the drawing** (idea 68). A level changes the parts of its own section and nothing else:

| Section of a tank | I | II | III | IV | V |
|---|---|---|---|---|---|
| Tracks and wheels | closer links | bolted wheels | teeth | track guards | golden hubs |
| Cannon | a sleeve | a thicker one | a fume extractor | a muzzle brake | a double brake, golden bands |
| Engine | a silencer | a wider grille | a raised deck | a fuel drum | two banded stacks |
| Armour | a front plate | side plates | a sloped nose | a turret plate | skirts with golden bolts |
| Cockpit | a cupola | its glass | an aerial | a sight | a range finder |
| Self-defence | smoke launchers | spaced armour | reactive armour blocks | active protection | an anti-drone jammer |

| Section of a small arm | I | II | III | IV | V |
|---|---|---|---|---|---|
| Barrel | a thicker collar | a flash hider | a heat shield | a compensator | golden bands |
| Action | an open port | a bigger handle | a side plate | a rear cap and a selector | golden engraving |
| Stock | a butt plate | a cheek rest | a recoil pad | a sling | a golden medallion |
| Sight | a leaf | a ring and a hood | a scope | a longer one | a large one, golden rings |
| Magazine | a floor plate | ribs | rounds in a window | a second magazine | a golden foot |
| Self-defence | steel helmet | body armour | night vision | camouflage suit | exo-shield |

A gun, a barrel and a magazine also grow longer with each level. Self-defence of a small arm is what the soldier beside it
wears, as the office names its five levels (`defence` in `functions/ca-models.json`).

What changed slides into place, for about a second: the parts that differ from what the page showed last, and only when the
same model was on it. With reduced motion, by the player's setting or the device's, the end state shows at once.

**Small drawings** stand on the models' cards: painted once held, else the blueprint as far as it is drawn. Each is kept once,
beside the gradients, and the card points at it (`small`), so the page stays light to draw again.

## The file

`cakit` is a lazy page of its own (`docs/game-source.md` › Lazy pages), asked for by the Bureau: about 27 KB compressed, and
one line at the game's start. The Bureau does not wait for it. It needs nothing of the game's, and nothing a player writes is
in it. It gives:

- `parts(id, sec)`: the drawing as a list, back to front, each part with its name, its phase, its section and its shapes;
- `model(id, {sec, done, now, held, was, n, alone})`: the same as groups for an SVG of 320 by 200;
- `small(id, o)`: a card's picture; `view(id)`, the part of the sheet it shows;
- `back(id)`, the painted look's scene, and `paper(id)`, the blueprint's sheet;
- `floor(id)`, the line it stands on; `muzzle(id, sec)`, where a shot leaves.

The look is the class on the SVG, `cak-pt` painted or `cak-bp` a blueprint: one geometry for both. Every model faces right
with its tracks on `GROUND`, so the battle pop-up (#834, [ca-battle-report.md](ca-battle-report.md)) uses the same drawings, turned round for the other side.

**A new model** (#874's artillery, #816's next tiers) is an entry in its workshop's table; a new workshop is a table and the
functions of its parts. The tests below then ask that every phase draws something and that every level of every section shows.

## Dark

Nothing outside the Bureau asks for the kits, and the Bureau opens only where Citadel Ares 1 is on. The suite ca-dark checks
that a nation of a real region never fetches them.

## Tests

- `test/ca-kits.test.mjs` (in `npm run test:fx`): every model drawn, no two alike; each phase draws a part; each of the 30
  levels changes its own section's parts and nothing else; the colours and shades of both themes and both looks; what moves
  and what does not; reduced motion; the page; the cards' small drawings; the file's size.
- `test/ca-bureau-e2e.mjs`: in a browser, all twelve models at all levels stay inside their sheet, an upgrade and a phase
  move, neither does with reduced motion, and a design record that arrives changes the drawing.
- `test/ca-dark-e2e.mjs`: nothing of it in a real region.

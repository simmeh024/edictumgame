# Three more city buildings (6 December 2026)

The owner picked these from a list of ideas on 6 December 2026. All three are Society buildings. The code is one section
of `game/edictum.html`, "three more buildings (6 December 2026)", just before the development news achievements.

| Building | Unlocks at | Cost | Hours | Effects |
|---|---|---|---|---|
| Aqueduct | 8.5 million | 20 timber, 10 iron, 8 goods | 5 | Public Health +3 once; growth +5% (more with upgrades); with Farm Estates in the city, food from the land +30%; no upkeep |
| Temple | 7 million | 12 timber, 10 goods | 3 | Religiousness +3 once (+4 under the state religion law), first 5 Temples only; Happiness +1 once; economy +1% (more with upgrades) |
| Philosophers' Hall | 7 million | 12 timber, 10 goods | 3 | Culture +2, Education +1, Civil Rights +1 once; goods +1 a day (more with upgrades) |
| Conservatory | 12.5 million | 20 timber, 5 iron, 30 goods | 6 | Culture +3, Happiness +1, Tourism +1 once; opens the Anthem Studio's Conservatory styles; one per nation |

## Rules

- **The Aqueduct's water** (`cb3Water`): a river's hex, a lake of the river network, or a lake of the map within 3 hexes
  of the city (`CB3_WATER`). `RIVERS(true)` makes the rivers on the spot, as `riverOf` does. The answer is kept per
  region and hex once the rivers are known. A dry city is told why in the Build tab (`NEED_TXT.water`), and the gaps
  (`cxfCould`) never suggest it there.
- **Irrigation** (`nbCity`): with an Aqueduct and Farm Estates in the same working city, `yieldOf('food') × 0.3`, times
  the city's mood multiplier, is added to the nation's food. The Aqueduct's row shows that food, or what it would bring
  with Farm Estates. The effects line says "aqueducts irrigate N more food a day".
- **A Temple or a Philosophers' Hall**: a city keeps one or the other. Once one is built or being built, the other is
  turned away (`bldProblemX`, `k:'have'`).
- **Religiousness**: paid like the opening effects, once per city (keyed in `n.bonce` as `cityId:temple`), and only
  while fewer than 5 Temples (`CB3_RELIG`) were finished before. Until now only the Grand Cathedral raised it.
- **The Conservatory's upgrades** (`ugx`: they do only this): the building opens Baroque, and each of its five upgrades
  opens one more style, in the order Sea shanty, Lullaby, Opera, Big band, Tango (`AN_CV`). `nbUg(n,'conserv')` keeps
  the best one the nation holds. The upgrade lines (`nbUgLine`) name the style each opens.

## The Anthem Studio

The six styles are composed by `src/anthem.js` (see `docs/anthem.md`). In the Studio they sit under **Conservatory**.
A closed style has a lock and says what opens it (`anCvWhy`). Anyone may pick one and listen. Save draft and Adopt stay
off unless the style is open, or the composition is the anthem already adopted. *Randomise all* picks only open styles.
The server takes the styles like any free style. It does not check the Conservatory, as with the Diplomata and the Map
Room.

## The premiere

Each nation of the region with a working Conservatory and an adopted anthem this page can play gets a line in the
region's chat (`cb3PremLines`, `sys:'prem'`): "The Conservatory of X premieres its national anthem, “title”", with a
button that plays it. It shows at the later of the two moments (the Conservatory finished, the anthem adopted), for 3
days (`CB3_PREM_DAYS`). Like the Games' lines, every game draws it from the records it already reads, and nothing is
written. It respects the chat window's floor (`RGC_SHOW`).

## Server

`functions/build-rules.js` `BQ_B` has the four buildings' hours (`node test/lib-buildings.mjs` prints it afresh).
`functions/anthem-rules.js` `AN.STYLES` has the six styles.

## Tests

- `test/city-buildings.test.mjs` (in `npm run test:fx`): the definitions, the water rule on a made-up map, one or the
  other, the Religiousness cap and the state religion, irrigation, the Conservatory's upgrades and styles, the Studio's
  locks, and the premiere lines.
- `test/anthem.test.mjs`: the six styles' fingerprints, progressions, rhythms, metres and grooves.
- `test/city-buildings-page.mjs` (`npm run test:city-buildings-page`, a CI browser suite, local mode): the Build tab with
  icons, the Hall turned away by a Temple, the Aqueduct's row, the Studio locked and then open, adoption, the premiere
  line playing the anthem, and the skyline.

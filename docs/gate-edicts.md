# Gate edicts: ten that give an Airport more gates

1 January 2027. The owner asked for "10 randomized edicts that expand the number of gates an airport has".

Code: `game/parts/js/2027-01-09-gate-edicts.js` (one list, `GAT_ISSUES`). Tests: `test/gate-edicts.test.mjs`, and in a
browser `npm run test:gate-edicts-page`.

## What a player sees

Ten edicts (`gat-*`) join the random draw (weight 2, like the economy edicts) of a nation that has a finished Airport with
room for another gate. Each is about one of the nation's own Airports, drawn at random too, and names its city.

| Id | Title | About |
| --- | --- | --- |
| `gat-mop-door` | The Door Behind the Mops | a complete gate that was built, opened and mislaid |
| `gat-apron-bus` | A Tour of the Tarmac | the bus to the aircraft takes four minutes, and its driver makes it twenty-five |
| `gat-perfume-maze` | Past the Perfume | the airport's shop stands where two gates were meant to be |
| `gat-cabbage-strip` | The Cabbages Beside the Runway | a farmer sells her field if a gate is named after her cow |
| `gat-orphan-plane` | Whose Aeroplane Is This? | an aircraft without an owner blocks a gate, and smells of soup |
| `gat-gate-seventeen` | Please Go to Gate 17 | the sign shows twenty gates, and there have never been that many |
| `gat-red-carpet` | The Gate That Nobody May Use | a gate for heads of state, with fresh grapes every morning |
| `gat-big-top` | Now Boarding in the Big Top | a bankrupt circus offers its tent as a terminal |
| `gat-mosaic-floor` | A Fish, a Bather and Half a Goat | an ancient mosaic under the place for a new gate |
| `gat-chess-gate` | White Moves First, and Leaves First | two airlines play chess for the same gate |

Every edict has three answers, in a different order each time: one adds **a gate**, one adds **two** and costs more, and
one adds none and gives something else. The line under an answer says which Airport, and from how many gates to how many;
so does the result page.

## The gates

- They are on the Airport at once, for good, and beside those of its tier (`AIR_RULES.gates`): an Airport of tier I with two
  more has three. Upgrades and retools leave them alone. A route takes one of them like any other.
- **At most four more on one Airport** (`AIR_RULES.more`). A nation whose Airports are all full is not asked these edicts.
  Edicts come back after thirty days, so without a limit the gates would never stop growing.
- They are kept on the building, `gx` in the city's `b` entry (`cxBldExtras`), so they go when the Airport does, and count
  for whoever holds the city. `airBld` reads them, `airPorts` adds them up. The staff's Air tab counts them
  (`functions/stats-air.js`).
- A page from before them would leave `gx` out of the record it saves: `SAVE_BV` 14 (13 is the Passport Studio's).

The numbers (one and two gates, at most four) are mine, for the owner to approve. A gate is worth one more route: a
passenger route brings 1 to 6 goods a day and burns oil.

## Writing one

- `{APT}` is the Airport's city (`gatPort`): one with room, the same all through an edict. Not in a title, which also stands in
  lists.
- `e.gate` is how many gates an answer adds. The other effects are an economy edict's (docs/economy-edicts.md).
- A nation remembers the edicts it has seen by number, so never add to the middle of `GAT_ISSUES`, move an edict or remove one.
  New edicts go in a list of their own, pushed after this one. Ids are permanent once live.

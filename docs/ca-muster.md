# Muster Day

Operation Citadel Ares, part 1b (#807; ideas 104, 437, 438, 440 and 28 in the private design document). The formula is
#787's (`functions/ca-muster.js`, signed off 18 Dec 2026; docs/citadel-ares-spec.md §1). Code:

- `functions/ca-muster-day.js`: the muster itself, ca1's go-live step, the portal's ops and the free move of the base;
- `functions/ca-golive.js`: Muster Day is the first of `CA_GOLIVE.ca1.steps`;
- `game/parts/js/2026-12-20-ca-muster.js`: the free move on the map, the line on the base's card, and Admin portal ›
  Forbidden Reach › Muster Day.

When Citadel Ares 1 goes live, today's army becomes units. Every nation of the real regions is mustered, players and
quit nations alike. Computer nations get theirs in the step after it ([ca-npc-armies.md](ca-npc-armies.md), #810).

## What a nation gets

From the army number its last save declared (`nations/{uid}.army`, the one the referee uses today), in one transaction:

| What | How |
| --- | --- |
| Units | `ceil(brigades × muster.perBrigade)`, at least one for each division: Bolt-action rifles and Landships (Mk 1) in the ratio `muster.mix` (2 : 1). Sealed in the army ledger as built (kind `build`, origin `muster`) |
| Divisions | `muster.divisions` (2), the units dealt between them like cards. The first is the nation's Guard. Each holds one battalion of each model, Green (`muster.exp`) |
| Readiness | grade `muster.grade` (V), full: the grade's points, with the Army Reserve and the "+3 bonus" when the nation has them (docs/ca-readiness.md) |
| A free base | a Fort near its capital, at level 1; the nation's military buildings then move into it and raise it to the level they need (#808, [ca-bld-move.md](ca-bld-move.md)). Marked `mu`: it counts neither against the bases a nation may hold nor in the price of the next one, and it brings no starter division (docs/ca-bases.md) |
| The mark | `caForces/{uid}.mu = {t, b, u, cv, base?, loose?}`: a nation that has it is never mustered again |

- **Not held to the caps** (idea 438). Mustered battalions may be over `battalion.max`, and two divisions may stand over
  their base's room. Such a battalion may give units away but takes none (docs/ca-divisions.md).
- **A base of its own already** (a tester in the Forbidden Reach): no free base. Its divisions stand at its first base.
- **Not on the map** (no capital): no base. The units are sealed and wait, loose, for its first base.
- **The old army fields** (`nations/{uid}.army` and the saved record's) are left as they are. The switch decides which the
  game reads, and turning ca1 back within 48 hours needs them as they were (#778).

The property the specification asks for holds on every record tried (test/ca-muster-day.test.mjs, the typical nations,
the spec's sizes and 300 drawn ones): every unit sealed is held in a division, none over the ledger, none left over, and
the strength after is never below the strength before.

## Where the free base stands

The server knows no map of who owns what (`territory()` is the game's alone). It reads what the saved records hold: each
nation's capital (`n.loc`, else its first city), its cities, its claims and the land it made, the region's free cities,
and every base already standing. It takes the hex nearest the capital, preferring, in this order:

| `how` | The hex |
| --- | --- |
| `own` | the nation's own land as the records show it: one of its claims, or within `MUSTER_CORE` (2) hexes of its capital and nearer it than any other capital. Empty (no city, free city or base), and at least `bases.gap` from every base |
| `near` | the same, but closer than the gap to another base (never on one) |
| `far` | any empty land hex within `MUSTER_FAR` (20) of the capital that is not another nation's claim or core, at least the gap from every base |
| `any` | any empty land hex within `MUSTER_FAR`, not on a base |

The nations of a region are taken oldest first, so the oldest nation picks first, and each base found is kept apart from
the next. Gold deposits, rivers, wonder sites and gold towns are the game's alone: a base that lands on one can be moved.

The base's name is a Fort's, with a word drawn from the nation's uid (`musterWord`): the same word every time.

## The free move

Muster Day's base may be moved once, free, within `MUSTER_MOVE_DAYS` (7) days of the region's own time (`mvu`; 1¾ real
days in the Forbidden Reach). On the map, a hex of the nation's own land shows **Move ‹base› here**. The page checks it as
a founding is checked (`cabSpotWhy`, as if the base stood nowhere: land, the gap, no city, gold deposit, river or wonder
site). The server checks the map, land, free cities and the gap again (civic op `caBaseMove`, part ca1, paced 5 a
nation, one back every 5 seconds). The base keeps its id, level, name, buildings and divisions. It gains `mvd` (when)
and `mvf` (where from).

Refused: another base (`ca_mv_not`), moved already (`ca_mv_done`), the week is over (`ca_mv_late`), the same hex
(`ca_mv_same`), and the founding's own codes (`ca_base_map`, `ca_base_sea`, `ca_base_free`, `ca_base_taken`,
`ca_base_near`).

## Keep it, or stand it down

At its first visit after Muster Day a nation is asked once whether it keeps these units or stands them down for their price
(#809, [ca-stand.md](ca-stand.md)).

## Where it runs

- **The go-live of ca1** (docs/forbidden-reach.md, "Putting a part live"). Its step `muster` dry-runs (reads only; at
  most 20 lines in the plan) and runs before ca1's switch turns on: its writes name ca1 on (`MUSTER_PARTS`). The step
  stays unready with the rest of ca1 until its go-live pull request (1f-18). Nothing else can muster a real region:
  `musterRun` refuses the world without `live: true`, which only the step passes. A run that fails half-way is safe to
  run again: a nation mustered already is left as it is.
- **The Forbidden Reach, at any time**: Admin portal › Forbidden Reach › Muster Day (admins only).
  - **Dry run in the Forbidden Reach** or **in the real regions** (`caMusterDry`, reads only): the totals, and per nation
    its brigades, units, division sizes, where its base would stand and which buildings move there (#808), as a table and a
    CSV file.
  - **Muster…** (`caMuster`, the Reach alone): one confirmation. The server runs the dry run again and refuses if its
    digest (the nations, which are mustered already, where each base would stand, and the buildings) changed. It moves the
    buildings of nations mustered before too. Written to the audit log
    as `ca_muster_reach`. A tester whose nation is founded again loses its forces and can be mustered again.

## Tests

- `test/ca-muster-day.test.mjs` (test:fx): the spot, the record, the property, the step, the free move's rules, the ops,
  and the page.
- `test/ca-muster-store.test.mjs` (test:admin, emulators): a muster written and run twice, a base already held, the
  portal (the dry run writes nothing, the digest, the audit, the world refused), the free move, and the civic callable.

The whole of milestone 1b, with Muster Day as its beginning (#811). Each part has tests of its own, in its own document; these look for
what goes wrong between the parts:

- `test/ca-part1b-store.test.mjs` (test:admin, emulators): six drawn walks of sixty steps. Two nations side by side are mustered, and
  then do what a player can, in an order nobody chose: the free move, a base founded and raised, buildings, divisions formed, changed
  and disbanded, readiness, drills, the army kept or stood down, and time with the resolver. After each step the ledger's chain holds, every unit is
  somewhere once, every division stands at a base of its nation, the bases keep the gap, the public summary is right and the region's
  one list of bases says the same, and the saved nation is as it was. What
  does not move a unit leaves each at its base with its experience, and nothing of the other nation is written. A refusal has a reason and writes nothing; a payment pays once. The draws are seeded, so a failure names its walk
  and its step and comes back the same.
- `test/ca-part1b-e2e.mjs` (`npm run test:ca-part1b`): two nations from Muster Day to the end in a browser, in the Forbidden Reach.
  Nothing is written but by the game, so each part starts from what the one before it left. One keeps its army, moves its base,
  drills, founds a second base and forms a new division; the other stands its army down.

## Choices that wait for the owner's OK

1. The free base is a Fort, with a word drawn from the nation's uid.
2. Where it stands: own, near, far, any (above), with `MUSTER_CORE` 2 and `MUSTER_FAR` 20, oldest nation first.
3. A nation that holds a base already gets no free one.
4. A nation not on the map is mustered with loose units and no base.
5. Units are sealed as kind `build` with origin `muster`: no new ledger kind.
6. The base starts at level 1, and rises to what its moved buildings need (#808).
7. The free move: once, within 7 days of the region's time, checked as a founding.
8. Computer nations have a step of their own, after this one ([ca-npc-armies.md](ca-npc-armies.md)).
9. Gold towns are not checked on the server (as for a founding).

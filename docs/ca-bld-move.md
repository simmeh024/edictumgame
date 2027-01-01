# The military buildings move to the first base

Operation Citadel Ares, part 1b (#808; ideas 49, 438 and 494 in the private design document). Code:

- `functions/ca-move-core.js`: the rules, pure: which buildings, at which level, and what a base becomes;
- `functions/ca-bld-move.js`: the transaction for one nation, the run over the regions, and ca1's go-live step `buildings`;
- `functions/ca-bases.js` `baseFound`: the move of a nation that founds its first base after the muster;
- `game/parts/js/2027-01-01-ca-bld-move.js`: the page (a lazy part), with one hook in the city sums (`CT_MOVED`,
  `game/parts/js/0070-cities.js`).

On Muster Day ([ca-muster.md](ca-muster.md)) every nation gets a free base. Its city military buildings then merge into
that base, with their upgrades. They take no building slot there, and the city blocks they leave are free.

| In the city | At the base |
| --- | --- |
| Barracks | Barracks blocks |
| Drill Ground | Drill Ground |
| Arsenal | Depot |
| Military Hospital | Field Hospital |
| General Staff, High Command | Staff HQ |

The Naval Dockyard stays in its coastal city until the nation has a naval base (part 2). The Fortress stays as its city's
defence. The Shore Battery and the Signals Station stay too ([ca-base-buildings.md](ca-base-buildings.md), the mapping).

## Nothing leaves the saved nation

The server never writes the saved nation (`nations/{uid}`). It marks the move instead:

- the army record: `caForces/{uid}.mb = {t, g, b, l, cv}`: when, in which region, to which base, at which levels, under which config version;
- the public summary: `caPublic/{uid}.mb`, the time, and with it the region's base map ([ca-base-map.md](ca-base-map.md), #1200), in
  the same transaction. Every page of the region reads it there, in the one document it follows.

While Citadel Ares 1 is on, a page that sees the mark leaves the five buildings out of the nation's cities. They stay in
the city's record (`ct.mv` in `cityState`). That is the whole turn-back (#778): once ca1 is off the pages stop reading the
mark, and each building stands in its city again with its upgrades. No step undoes anything, and nothing can be lost on
the way. `SAVE_BV` is not raised: the record has no new field. `normCities` keeps 30 buildings a city instead of 25, so a
full city and its five moved buildings both fit.

## The levels

Of several buildings of one kind, the best counts (`movedOf`). Its level at the base (`movedLevel`):

| Upgrades | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- | --- |
| Barracks, Drill Ground, Arsenal, Military Hospital | I | II | III | IV | V | V |
| General Staff | I | I | II | II | III | III |
| High Command | IV | IV | IV | V | V | V |

What is paid for counts as finished: a building under way or queued, its upgrades under way and queued, and a retool to
High Command.

At the base (`moveInto`):

- a building of the same kind that stands there already keeps the higher of the two levels, and gives its slot back;
- one being built there that the move overtakes is done with; its payment stays spent. One that would end higher goes on;
- the base itself rises, free, to the level its highest moved building needs. It is never lowered. A base being raised
  already is left to finish, and its moved building stands above its level until then;
- one Staff HQ per nation: it goes to the base that has one or is building one, else to the first base;
- every new level is sealed in the army ledger (kinds `bld` and `base`, origin `bldMove`).

## What the old buildings still do

| | After the move |
| --- | --- |
| Their city blocks | free (below) |
| Their daily upkeep, and the mood they gave or took in their city | stop |
| Army strength, the share of people saved in a war, a shorter wait for readiness, the Arsenal's readiness, the training pacts a Barracks hosts | stay, and now work for the nation itself, whoever holds the city |
| Bases and land a General Staff allows | stay; a Staff HQ counts as a General Staff, and from level IV as High Command (`bldHQ`) |
| Being asked for (research, the outfitters, the Intelligence Bureau, achievements) | met by the base's own building; level II and up counts as one upgrade less than its level |
| Being in gold, for its city's milestone block | stays |

So a building moved is worth what it was, and the base's own effects come on top. One of them starts with this part: the
Staff HQ's army strength (`bb.army`). In a battle it is in the **support** bucket of both sides' divisions, not of a Home
Guard. It counts in attacks that arrive, in sieges, in the battle report (the line "Staff HQ") and in the odds. The odds
read a foreign base's buildings nowhere, so against a nation that has a base the worst case takes a Staff HQ of level V.
Military Power leaves it out.

A base that falls takes its buildings with it. They do not come back from the city's record, except by a turn-back.

## The blocks they leave

- In the **Forbidden Reach** they are free at once.
- In a **real region** they are kept free until 48 hours after ca1 went live there (`since.ca1`), as #778 asks: while
  the part may still be turned back, the building must have its block to come back to. `blkOf` counts them out (`held`),
  and the city says until when.

None of the five can be built in a city any more, in any real region where ca1 is on, and by a nation of the Reach once
it has moved. The plans say where it stands or is built now. Work that was under way finishes in the record by itself;
it is not in the queue and cannot be called off for a refund. An upgrade of a moved building that is still running keeps its
city's builders busy until it is done, as it did before the move.

The server's own list of the queue does not know the mark. So a nation with moved works under way may for a few hours have
fewer places in its queue than the page shows, and a save that passes the limit waits until they are done.

## Who is moved, and when

- **A nation with no base** (no capital at the muster, or no hex for one) keeps its buildings in its cities, working as
  before. They move in the transaction that founds its first base (`moveFirst`), and that base starts at their level.
- **A nation that moves to another region** leaves its bases behind, as before. Its buildings stand in its cities again, and
  move into the first base it founds there.
- **A nation with no military building** is marked too: from then on it builds them at its base.
- **The real regions**: by ca1's go-live alone, as its step `buildings`, after `muster` and before `npcs`. `moveRun`
  refuses the world without `live: true`. A run that fails half-way is safe to run again.
- **Going live again** after a turn-back looks at every nation once more and raises what was upgraded in a city meanwhile.
  Nothing is lowered.
- **The Forbidden Reach, at any time**: Admin portal › Forbidden Reach › Muster Day. The dry run has a column
  **Buildings** (also in the CSV file) and says how many nations would be moved. **Muster…** moves those mustered
  before this part was built too. A nation that has moved is left alone, so a building it has lost since stays lost.
- **Computer nations** have no such buildings in a saved record; their armies are #810's.

Dark until the go-live: everything above is asked behind `caHere('ca1')` on the page and the ca1 gate on the server. The
real regions are unchanged while the switch is off.

## Tests

- `test/ca-bld-move.test.mjs` (test:fx): the levels, the base, the first base founded, the report, the Staff HQ in the
  limits and in a battle, and every rule of the page.
- `test/ca-bld-move-store.test.mjs` (test:admin, emulators): a nation moved and moved twice, none without a base, the
  turn-back round trip with the saved nation byte for byte the same, going live again, and the portal.
- `test/ca-bld-move-e2e.mjs` (test:ca-bld-move, browser): off, on and turned back in a real region; in the Reach a full
  capital, the portal, the base's buildings, and another building on a block they left.

## Choices that wait for the owner's OK

1. Nothing is taken out of the saved nation; a mark moves the buildings, and turning ca1 back undoes it by itself.
2. Of several buildings of one kind the best counts; one level for the building and one for each upgrade, V at most.
3. A General Staff arrives at level I to III and High Command at IV or V; a Staff HQ of level IV or V is High Command.
4. A base too small for its moved buildings rises free to the level they need.
5. What is under construction or queued counts as finished for the base, and cannot be called off any more.
6. The old effects stay for the nation, without upkeep and whoever holds the city; the base's own come on top.
7. The blocks are free at once in the Reach, and after 48 hours in a real region.
8. A nation without a base keeps its buildings in its cities until it founds its first.
9. The five can no longer be built in a city; the base's own count wherever one is asked for.
10. The Staff HQ's army strength starts now, for divisions in attack and defence, not for the Home Guard.
11. Buildings lost with a fallen base do not come back from the city's record.
12. The Shore Battery and the Signals Station stay in their cities, like the Dockyard and the Fortress.

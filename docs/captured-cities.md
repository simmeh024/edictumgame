# Captured cities and the Hall of Keys (24 December 2026)

A player took an eleventh city in war and only then heard, from a toast, that a nation could hold ten. The owner:

> increase the cap to 50, put this clearly into the help list, add a new building, give me some good names that can
> increase the cap per 10 per level, also a retool to II with 2 options to increase the cap further or some other benefit

and: "there can only be one building of this in the nation". The rest (the names, the unlock, prices, hours and upkeep, and
what the House of Concord does) was put to the owner by the PR-merge session, which passed on a yes on 24 December 2026.

- **Game**: `game/parts/js/2026-12-24-hall-of-keys.js` (the building, its two lines, the desk, How to play). The limit
  itself is in `0070-cities.js` (`CQ_MAX`, `CQ_LV`, `CQ_HARD`) and `0990-capital-taken.js` (`cqCap`, `cqHeld`, `cqFull`).
- **Server**: `functions/build-rules.js` `BQ_B` (the hours) and `functions/city-keep.js` (a save by an older page). The limit
  itself has no server part, as before.
- **Tests**: `test/hall-of-keys.test.mjs`, `test/city-keep.test.mjs`, and a save in `test/server-save.test.mjs`.

## The limit

Every nation may hold 50 captured cities (10 before). Captured capitals and cities count, and so do free cities,
settlements and tribes that joined: every city record with `cq`. A city only occupied does not count.

| | Room in all |
|---|---|
| No Hall of Keys | 50 |
| Hall of Keys, and each of its five upgrades | 60, 70, 80, 90, 100, 110 |
| Tier II, Viceroy's Court, and each upgrade | 120, 130, 140, 150, 160, 170 |
| Tier II, House of Concord | 110 |

The House of Concord settles captured cities in 7 days instead of 14, a
day sooner with each upgrade (2 at gold II), and makes every captured city 10 points more loyal, 2 more with each
upgrade (20 at gold II).

## The building

One per nation, Defence group. It unlocks at 50 million people, costs 60 timber, 40 iron and 60 goods, takes
8 hours and uses 2 goods a day. The Governorate (tier II) costs 416 food, 150 timber, 80 iron and 150 goods before the
game's 20%, takes 24 hours and uses 4 goods a day. Its pictures are to come (`BLD_ART`).

A captured city that holds a Hall of Keys comes without it when the taker already has one (`cqKeeps`). It works only while
the nation holds the city it stands in. Two on the record (a lost one won back) never add up: the best one counts.

## Losing room

`cqCap` can fall: the Hall's city is taken, or the Hall goes. The nation keeps every city it holds and takes over no more
until there is room again. A player can make room by abandoning a captured city on the Cities
page, in peacetime, as any city but the capital. That is why a record is cut at `CQ_HARD` (170) and not at `cqCap` (`normCities`).

## No room left

- An answer that would keep a city, or a captured capital, is turned back before anything is decided, and the edict waits.
  Its other answers work.
- Before this, the edict was spent, the city stayed under occupation for good and its fate could not be decided again.
  Such a city comes back to the desk once, at the player's next save with room (`ckAgain`, `n.ckr`). A captured
  **capital** refused this way does not: the record cannot tell it from one left in ruins on purpose.
- Buying a free city, its referendum and storming a tribe's village say there is no room before anything is paid. Settling
  an abandoned settlement does not check.

## Where a player reads it

How to play has the topic **Captured cities** in its contents, and Cities, War and the glossary name the limit. The count
stands on the Cities page, in the war office, in the attack panel of an enemy city and on the edict's answers.

## Longer lists

Lists sized for ten captured cities grew with the limit: the fates decided and cities razed (`CQ_KEEP`, 250; 20 and 60
before), the cities a besieger reports as held by others (300; 40 before, in the game and in `functions/index.js`), and
the cities the referee reads for a General Staff or a Drill Ground (300; 200 before).

## A page from before 24 December 2026

A tab keeps the build it loaded. An older one keeps the first ten captured cities of a record and no Hall of Keys, so its
next save wrote the nation without the rest. `functions/city-keep.js`, called for both ways of saving (`settleSave`), puts
back what such a page could not see:

- the captured cities past the tenth, and those put back before (`cqk`, their ids, on the saved record: a tab that never
  reloads goes on without them);
- the Hall of Keys, in its city or in the capital packed up for a move (`mvCap`);
- the fates decided and the cities razed past the 60, 20 and 60 it keeps (`ccd`, `cqd`, `czr`).

What its player gave up stays given up: a city abandoned or let go, one lost in war, a colony given up, a capital that
fell, a nation that moved or was founded anew.

This build's page signs what it saves: `cqw`, the count of what it holds. The server leaves a signed save alone. It is a
count and not a plain mark, because an older page keeps a field it does not know in the copy it leaves in the browser
(`_fk`): a copy whose count is not its own was cut, is not signed, and is made whole by the first answer (`cq`,
`ckTakeBack`).

Not covered: an older tab that settled its nation's long absence (25 days or more) would get back a hidden city that had
meanwhile become a free city.

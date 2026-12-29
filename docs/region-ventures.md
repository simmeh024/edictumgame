# The region's ventures (17 December 2026)

The owner asked for ideas to make joint ventures regionwide, picked eight of twelve (1, 2, 3, 4, 5, 6, 8 and 12), saw
them drawn on one preview sheet with rules, numbers and mock-ups, and answered "Build part 1", then "Build part 2",
"Build part 3" and "Build part 4". The first answer also took the sheet's three proposals:

- computer nations may be stations on a regional line, but never grant right of way (part 2, built);
- a nation's own railways must carry the Trunk Line across its land (part 3, built);
- a city gains at most +30% output from ventures altogether (part 1, built).

The work comes in four parts:

| Part | Ideas | Where |
| --- | --- | --- |
| 1 | Linked abroad (4), Crossroads (5), the region's network (8) without the World ranking table | game only (built) |
| 2 | Levels (12), regional lines (1), right of way (2) | the venture record and new server operations (built) |
| 3 | The venture board (6), the Trunk Line (3) | the Assembly, the region page and new server operations (built) |
| 4 | The World ranking's Regions table (8) | the weekly ranking job and the World ranking page (built) |

## Part 1

Nothing new on the server. Like the transport networks, all of it is worked out in the game from the ventures every
page already reads (`ventures/`, `JV.docs`). The server does not repeat any venture's effects.

Code:

- `game/parts/js/0050-war-alliances-and-spies.js`: `JV_NET`, the numbers, beside `JV_RULES`, as the cities and the
  economy read them before the venture part runs.
- `game/parts/js/0860-joint-ventures.js`: the rules, beside `jvFlow` and `jvCityFx`:
  - `jvOpenAt(V, T, now)`: open as `jvState` says, read without `cityState` (city mood asks while `cityState` is still
    working the cities out). A road's or railway's end city is the nation's own record, or a computer nation's city, on a
    hex it still holds. `jvWhole(V, T, false)` checks the route alone.
  - `jvNet(T, now)`: the region's network, memoised by territory, minute and `JV.rev`.
  - `jvCross(n)`, `jvEndsAt(T, cell, hi, now)`: crossroads.
  - `jvFlow`: +2% for a deal between two nations on one network with no flow of their own.
  - `jvCityFx`: shares added up per city, the crossroads' goods, and the +30% limit.
- `game/parts/js/2026-12-17-region-ventures.js` and `game/parts/css/2026-12-17-region-ventures.css`: everything shown.
- `game/parts/js/2026-12-15-almanac-year.js`: `ALY_PAST_MORE`, so other parts can add dated lines to the Past view.

Tests: `test/region-ventures.test.mjs` (in `test:fx`), and two checks in `test/ventures-e2e.mjs` (`npm run
test:ventures`): the capital linked abroad, and the region page's card.

### The region's network

- Two nations with an open road, railway, toll bridge or sea tunnel between them are on one network, and so is every
  nation joined to either by another open venture. Computer nations are on networks too.
- **Connected:** the player nations on the largest network (the one with the most player nations, two at the least), out
  of all the region's player nations. It is floored to a whole percent.
- A venture counts while it is open: built, in force (an ended one closes when its notice runs out), the two at peace,
  its route still theirs and, for a road or railway, a city of each still at its ends.

### Linked abroad

- A city linked to its capital by its nation's own routes (`mpNets(...).linked`), and the capital itself, gains +1 mood
  for each foreign capital its nation reaches through open ventures, up to **+4**. The line reads "Linked abroad: 5
  foreign capitals, through joint ventures" and follows the line for the capital's own routes.
- Computer nations' capitals count.
- A deal with a nation on the same network flows **2%** more, unless a road, railway or sea tunnel of their own between
  them already makes it flow more (the best one counts, as before). The Trade page says which: "The Avel–Bel road: flows
  5% more", or "Linked through Bel by joint ventures: flows 2% more".

### Crossroads

- A player's city where **3** or more open ventures end is a **Crossroads**: +6% goods, +2 mood. With **5** it is a
  **Grand Crossroads**: +12% goods, +3 mood. Every kind counts, a bridge or tunnel only when its end is the city's hex.
- Shown: a chip on the Cities page (overview and cards), a mood line, a line under the city's mood with what its ventures
  add and how many more make the next level, a compass ring on the map (two for a grand one; with the transport networks
  shown), and a newspaper item the day the third (or fifth) venture opens: "All roads lead to Questmark".
- Computer nations' cities gain nothing, as from any venture.

### The limit

- All a city gains from ventures together stops at **+30%**: their shares, and the crossroads' goods with them. Tolls are
  not output and come on top. The line under the city's mood says when the limit holds.
- On the city (from `jvCityFx`): `jv` the share of each resource, `jvg` the goods' share when the crossroads adds to it,
  `jvn` the ventures ending there, `jvx` its crossroads level, `jvcap` when the limit held it back.

### The region page

A card, "The region's network", after the others: the share in large figures, "6 of 12 player nations on one network",
a small map of the region's land coloured by network (the largest, another, on none) with the open ventures, the ones
being built dashed, and the capitals; the hubs (the most partners, two at the least); and the venture being built that
would grow the largest network most: "When Karvesk and Questmark finish the Karvesk–Questmark railway on 18 Dec 2026, the
two networks join: 9 of 12."

### The Almanac

- **Past view:** the day the region passed 25, 50, 75 and 100%: "The Meridian Reach is half connected: 6 of its 12
  player nations now lie on one network of joint ventures." The game replays the ventures' own dates (each opening and
  each closing) against today's player nations. A war or lost land leaves no date in the record, so the replay counts a
  venture open from the day it was built until it closed. Falling back below a mark and passing it again is a new entry.
- **Ahead (your region):** a venture being built that would grow the network, on the day it opens.

### Honours

- **All Roads Lead Here** (silver): make one of your cities a crossroads.
- **One Region** (gold): be on the region's network when it joins every player nation of the region, six at the least.

Both are tallies (`jvx`, `jv1r`) set once at a commit while it holds, as the ventures' own (`jvj`), and read at the next.
A nation on the network while the region is whole earns One Region at its next commit, so a ruler away that day earns it
on their return only if the region is still whole.

### Help

Help has an entry "The region's network of ventures" (`HELP_EXT`, `jv-net`) with the numbers above.

## Part 2

The venture record grows, and the server answers four new requests beside the four it had (offer, answer, withdraw,
end). As before, the game works out what every venture gives; the server keeps who agreed and who paid.

Code:

- `functions/venture-rules.js`: the new numbers (`JV_LV_*`, `JV_LINE`, `JV_WAY`, `JV_WAY_TOLL`, `JV_ANSWER_WIDE`) and the
  helpers both sides use: `jvMembers`, `jvStops`, `jvNowLine` (a line as it stands, after stations at its ends left),
  `jvLevel`, `jvLevelSince`, `jvUpWaiting`, `jvWays`, `jvComplete`, `jvCostAt`, `jvBuildHours`, `jvLineRoute`, `jvLeave`,
  `jvHoldsFor`. The comment at its end says how each new field is kept.
- `functions/ventures.js`: `jvOffer` reads a line (members in order, a station of each) and the nations a road or
  railway crosses, and asks each of them; `jvAnswer` takes each member's half until all have paid; `jvGrant` answers for
  a right of way; `jvEnd` lets a station at either end of a line leave, a nation crossed withdraw, and anyone else end it;
  `jvUp` and `jvUpAnswer` the next level; `jvRound` a new route round a nation that withdrew. `jvDrop` takes a deleted
  nation off the end of a line, or off a right of way.
- `game/parts/js/0050-war-alliances-and-spies.js`: the same numbers in `JV_RULES` (`lv`, `line`, `way`, `wayToll`,
  `answerWide`).
- `game/parts/js/0860-joint-ventures.js`: the game's copies of the helpers, then everything that read a venture as two
  nations reads its members and stations instead (`jvWhole`, `jvState`, `jvOpenAt`, `jvNet`, `jvEndsAt`, `jvFlow`,
  `jvCityFx`, `jvName`); the route across other nations (`jvLeg`, `jvCrossable`, `jvAcross`); the record's new entries;
  the Ventures tab and its form; the map, the hex panel, the bell, the honours and Help.
- `game/parts/js/2026-12-17-wider-ventures.js` and `game/parts/css/2026-12-17-wider-ventures.css`: a line's route and
  stations (`jvLineSite`, `jvNextStations`), the words for a right of way, the next level and building round
  (`jvMoreHTML`), and the newspaper's items.
- `game/parts/js/0820-badge-on-every-page-that-needs.js`: the Diplomacy page's list names who asks (`jvAsk`).

Tests: `test/wider-ventures.test.mjs` (in `test:fx`), and the browser suite `test/ventures-e2e.mjs` (`npm run
test:ventures`): level II proposed and built with a computer nation, a right of way asked, granted and withdrawn, a
regional line of three proposed, accepted and left, and a line read wrongly refused with its half given back.

### Levels

- Every kind has three: Border road, Paved highway, Grand trunk road; Border railway, Double track, Express line; Toll
  bridge, Stone bridge, Grand bridge; Sea tunnel, Twin bore, Great tunnel. A regional line keeps its name with its level.
- Level II may be proposed once a venture has been open **7 days**, and level III **14 days** after level II was built.
  Any member proposes and pays its part; every other member has **3 days** to pay theirs, or every part comes back. A
  computer nation pays nothing and agrees at once.
- A part costs **1.5** times the half for level II and **2.5** times for level III (the Express line: 200 iron, 125 goods,
  1,000 timber each). Since 26 December 2026 a part of a sea tunnel also takes **700** food for level II and **1,500** for
  level III. It takes **2** and **3** times the hours, and the venture stays open at its level meanwhile.
- It then gives **1.5** and **2** times as much: the share of output at each end, the flow of deals, the tolls, and a
  right of way's toll.
- Shown: three pips beside the venture, "Next, the express line: ..." under it with its part and the button to propose
  it, a heavier line on the map with the level's numeral, and a newspaper item the day it opens.
- Record: `lv` and `lvd` (the level, and when it was reached, once a later upgrade folds the last one in), and `up`
  `{id, lv, by, t, x, ok, st, at, d, dby}`. A part in the record is `{v, w:'u', id, k, lv, t, o}` (`o`: proposed it).

### Regional lines

- A regional road or railway joins **3 to 6** nations, a station city in each, from one to the next, each leg at most
  **16 hexes** through the two members' land or across a right of way. The proposer is the first station; the game
  finds each leg from the last station to the nearest city of the next, and never crosses a hex twice.
- Every member pays one half, and has **3 days** to accept; a computer nation agrees at once by its affinity, as for a
  pair. It is built once every member has paid, in the kind's hours for each leg.
- Every station city gains the kind's share (road 4%, railway 8%) and **1%** more for every station beyond two; deals
  between any two members flow 5% more. It counts once at each station for crossroads, and joins all its members into
  one network.
- It counts as one of each member's five, and closes while any two members are at war.
- A station at either end may leave with 3 days' notice (`out`), and the rest goes on, two stations at the least. A
  station in the middle can only end the whole line. Either costs 10 goodwill with each other member.
- Named for its end stations: "the Harrowgate–Orrin's Ford Line" for a railway, "Way" for a road.
- Record: `m` (members in order), `c` (stations), `ok` (who has paid); `a` is the proposer, `p` every member.

### Right of way

- A road or railway may cross up to **2** player nations that are not members, if each agrees. A computer nation is never
  crossed. The partner list gains the nations two borders away, shown as "across Questmark".
- A nation crossed pays nothing and earns a toll a day while it is open: **5 goods** for a road, **8 goods and 3 iron**
  for a railway, times the level's share. It has 3 days to answer; refusing declines the venture and every half comes
  back. It closes while a member and a nation crossed are at war.
- It may withdraw with 3 days' notice (`wo`), which costs 10 goodwill with each member. The venture is cut from then until
  a member builds it round (`jvRound`): a new route between the same stations through the members' land and the nations
  that still grant it, ready in the kind's hours (`rd`). Building round also mends a venture cut by land that changed
  hands.
- Shown: on the asked nation's Ventures tab ("Offerland and Orrin Vale ask for right of way" with Grant and Refuse), as a
  "Right of way" row while it is in force, and on the map as a purple bar where the road enters and leaves the land.
- Record: `w` (nations crossed), `wg` (granted), `wo` (withdrawing).

### Honours

- **Paved With Good Intentions** (silver): take a joint venture to level II (`jvlv2`).
- **Express Service** (gold): take one to level III (`jvlv3`).
- **Many Stations** (silver): take part in a regional line (`jvline`).
- **Toll Keeper** (bronze): grant right of way across your land (`jvway`).

Help's entry "Joint ventures" has three new paragraphs with the numbers above.

## Part 3

Two things: the Assembly may charter a trunk line, which the nations along it build with the ventures they already
have; and a board where a nation calls for partners before it proposes anything.

Code:

- `functions/venture-rules.js`: `JV_CALL` (the board's numbers) and `jvCallOpen`.
- `functions/ventures.js`: `jvCall`, `jvCallAnswer` and `jvCallClose`; `callText`, the line the region chat shows; and
  `callBuilt`, which marks a call answered when a venture proposed from it is agreed (in `jvOffer`, `jvAnswer` and
  `jvGrant`). `jvDrop` deletes a deleted nation's call and its answers to others.
- `firestore.rules`: `jvcalls/{uid}` is read by signed-in players and written only by the server.
- `functions/civic.js`: the resolution `regtrunk` (`propose` reads its two ends, `identityOf` keeps it as the region's
  `tl`, `DECIDE` says what the debate is about). `functions/assembly-engine.js` is regenerated
  (`node tools/build-civic.mjs`) for the computer nations' votes.
- `game/parts/js/0200-everyone-else.js` and `0210-assembly-round-three.js`: the resolution in the Assembly, its form,
  its effect box and the region's identity (`asmIdent(now).tl`).
- `game/parts/js/0050-war-alliances-and-spies.js`: `JV_TRUNK` and `JV_RULES.call`.
- `game/parts/js/0860-joint-ventures.js`: two hooks, `jvTrunkFlow` (in `jvFlow`) and `jvTrunkCities` (in `jvCityFx`,
  before the limit), and the record entry's `cl`.
- `game/parts/js/2026-12-17-trunk-line.js` and `game/parts/css/2026-12-17-trunk-line.css`: everything else below.

### The trunk line

- **Charter:** a region decision of its own, "A regional trunk line", naming two nations of the region, players or
  computer nations. The form allows it only when their capitals lie at least **40** hexes apart and no earlier trunk line
  is still unfinished (the server has no map, so the game checks both). Computer nations at either end vote for it. A
  later charter replaces it, as a later motto does.
- **The corridor:** the cheapest way over the map from capital to capital, a hex of land costing 1 and a hex of water 3
  (`tlCorridor`), and the nations on it in order. It is a plan, shown on the region page and as a dotted line on the map.
- **What counts:** railway ventures (a pair's, or a regional railway's legs) and sea tunnels. Across each nation its own
  railways carry the line (its finished rail, sea tunnel and bridge routes joined, `tlRailNet`): a station in another city
  than the one where the line comes in needs one. A computer nation's cities count as joined. Any chain of these from one
  capital to the other counts, along the corridor or not (`tlChain`, the fewest legs).
- **States:** open (it runs from end to end), paused (every leg built, one closed by war or cut) or being built.
- **While it is open:** every station city on it (the two capitals and every city where one of its legs ends) works
  **5%** more, inside the +30% a city may gain from ventures; every deal between two nations of the region flows **2%**
  more. The Cities page says so under the city.
- **The region page:** a card with its name, its charter, and either "Open" with its stations and a plaque naming its
  builders, or each stretch of the corridor (open, being built until a date, closed, offered, planned) with "Propose it"
  for a nation at either end, and "Across Bel: needs its own railway from Bel City to Bel Harbour" where one is missing.
- **The map:** a gold band under its legs (paler while it is paused), the dotted corridor until it opens.
- **The newspaper:** "Avel to Dun, by rail" on the day it first runs from end to end.
- **Honours:** The Iron Road (gold) for each nation with a venture on it the day it opens (`jvtl`), which also unlocks the
  postmark "Trunk Line".

### The venture board

- A nation posts a call from the Ventures tab: what it would build (any kind, a regional road or railway
  included), from which of its cities, toward anyone, anyone in one direction, or one nation of the region, and a note
  of up to 140 characters. It is free, open for **7** days, one at a time, and announced in the region chat (unless the
  nation is silenced there).
- Others see it on their Ventures tab, and count themselves in with one tap, or see why they cannot: a call for another
  nation, not in that direction, or no route for that kind between them. Up to 40 may answer; an answer binds no one. A
  blocked nation's calls are not shown.
- The caller's tab lists who answered, with "Propose to them" (a pair) or "Add as a station" (a line), which fills the
  proposal form. A proposal made that way carries `cl`, and the call is marked answered (`st: 'built'`) when the venture is
  agreed; it shows as answered for a day. The caller may close it at any time; staff may take any call off the board, and
  the audit log keeps it.
- Since 29 December 2026 a call may be for a joint air route or a shared airline (`air`, `lair`, `docs/air-routes.md`). It starts
  at a city with a finished Airport, and proposing from it opens the Air routes page.
- The chat shows the announcement as a card with "See the call"; the region page lists the open calls; the bell tells a
  caller who answered, and a nation that a call names.
- Record: `jvcalls/{uid}` `{a, reg, nm, k, c, cn, to, tn, dir, x, t, ex, ans: [{u, nm, t}], au, st, bt?, bv?}`. The
  listener is `frontier.calls` (`docs/initium-maxima/listeners.md`).

Help has a new entry, "The trunk line and the venture board".

Tests: `test/trunk-line.test.mjs` (in `test:fx`): the shared numbers, the corridor and the chain on a small map, a
nation's own railways across it, the effects inside the limit, the pause at war, the form's checks, the Assembly's wiring
and the board. The browser suite `test/ventures-e2e.mjs` posts a call, opens it from
the region chat, answers it, proposes from it and closes it, tables a trunk line from the Assembly's form, then writes a
charter as the server keeps it and builds the railway that opens the line. The emulator suite `test/civic.test.mjs`
(`npm run test:civic`) refuses wrong ends, tables a line on the server and closes a count that sets the charter.

## Part 4

The World ranking (Census, `#ranking`) has two tabs since 18 December 2026: **Nations**, as before, and **Regions**
(`#ranking/regions`), the regions by how connected their joint ventures make them. The region page's network card leads
there ("Best connected regions").

The rules:

- A region's figure is the one on its own region page: the player nations on its largest network, out of all its player
  nations (`jvNet`, part 1). Computer nations can link a network and are not counted; a nation a moderator has hidden is
  in neither figure.
- The largest share stands first, by the fractions themselves and not the percents shown. Between equal shares, the
  region with more nations on its network stands higher; equal in both, they share a rank.
- A region needs 6 player nations to be ranked (`NET_MIN` in the job, the game's `JV_NET.one`, as for the honour One
  Region). Otherwise a region of two nations with one road between them would lead the world at 100%. Smaller regions are
  listed under the table with their figures, unranked.

The count:

- The weekly job (`jobs/stats/world-rank.mjs`) already opens every region with the game on Monday. It now also reads
  `ventures/` once, with the same point-in-time read, and hands each region's page its own. `wrlNetBake` in the game sets
  them and asks `jvNet`, so no copy of the rules is kept.
- The job ranks the answers (`rankNets` in `world-rank-core.mjs`) and keeps them as `nets` on `rankWorld/meta`, which
  every reader of the ranking loads already: no new document, rule, index or read for players.
- Should the networks fail to be counted, in any region, the nations' ranking goes out without `nets`, and the run's
  report says why (`netWhy`). The tab then says when the regions are counted next. The same holds until the first Monday
  after this goes live, or until someone runs the World Ranking workflow by hand with **force**.

Code: `game/parts/js/2026-12-18-region-ranking.js` and its stylesheet, `wrlView` in `0460-world-ranking.js`, and the job.

Tests: `test/region-ranking.test.mjs` (in `test:fx`): the order, the small regions, the count on a small map, the words
and the wiring. `npm run test:world-rank-page` shows the tab in light, dark and on a phone; `npm run test:world-rank`
runs the job on the emulators over an open venture between two players and reads the result as one of them.

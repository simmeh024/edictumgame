# The top end: achievements and prestige ranks

The owner asked on 23 December 2026:

> check the current achievements and prestige ranks and add new ones to balance it on the top end

The owner set no numbers. Every goal and threshold below is **my call**.

- **Game**
  - `game/parts/js/2026-12-23-top-honours.js` holds the 57 new achievements. It is eager, because achievements must be
    in the register and checked at every commit from the start.
  - `ACH_RANKS` (`0150`), `ID_BD` (`0140`), `ID_BD_CV` (`0170`) and the border styles (`css/0030`) hold the 20 new ranks.
- **Server**: a line in the channel of two alliances kept a rank only up to place 99, and without the numbering it is a
  place on, so the top ranks were lost there and others read wrongly. It now takes `RC_RANKS` (299) and `rkn`, as the
  chat does (`functions/diplomacy.js`).
- **Tests**: `test/top-honours.test.mjs` (in `test:fx`), `test/rank-ladder.test.mjs`, `test/rank-borders-e2e.mjs`.

## What was out of balance

Measured on the public records of the 298 nations active in the last fortnight, about 50 days after launch.

- **The ladder stopped early.** The achievements paid 56,930 prestige in all, and the last rank, The Open Book, asked
  44,400. The last 12,530 prestige led nowhere.
- **Some counts had been outrun.** The furthest nations stood at 956 buildings (last goal 120), 3,824 claims (150),
  54 cities (30), 489 buildings with the gold block (60) and 11,352 of every resource (400).
- **Some categories had no top.** Cabinet and Currency stopped at Gold. Passport, the press, Certamen, society,
  government, the economy, buildings, exploration and diplomacy had no Obsidian.

| | Before | After |
|---|---|---|
| Achievements | 1,102 | 1,160 |
| Platinum / Prismatic / Obsidian | 124 / 51 / 20 | 144 / 74 / 35 |
| Prestige in all | 56,930 | 71,030 |
| Ranks | 103 | 123 |
| Top rank | The Open Book, 44,400 | The Ledger Itself, 68,000 |

"After" counts Crowned at Olympia (Par Pari, Season II), which came with another change the same day.

## The achievements

20 Platinum, 23 Prismatic and 14 Obsidian: 13,600 prestige. Where a count had been outrun, the Prismatic stands about
where the furthest few are now and the Obsidian well past them all. Where a category had no top, its Obsidian asks for
several things at once. Every Obsidian is secret until it is earned.

| Category | Platinum (100) | Prismatic (200) | Obsidian (500) |
|---|---|---|---|
| Land | 1,000 claims | 2,500 claims · 50 cities · 25 World Cities · 40 provinces added | 5,000 hexes at once |
| Buildings | 50 at tier II | 200 at tier II · 400 buildings · 150 gold blocks | 1,000 gold blocks |
| Economy | income 200,000 · 2,500 of every resource | income 1 million · 10,000 of every resource · output of 1 quadrillion | output of 10 quadrillion |
| Government | 12 kinds of state · parliament of 1,000 seats | 20 kinds of state · 100 policies in force | all 27 kinds of state |
| Society | six good figures at 80 together · 50 welcome baskets | the six at 90 together | nine figures at 90 together |
| Exploration | five kinds of lunar building at level III | 250 expeditions · 50 first discoveries | 100M people on the Moon and on Mars, and all belt research |
| War | 1,000 brigades · level 3 walls round 20 cities | | |
| Diplomacy | a treaty 100 days old | a treaty 365 days old | all 14 treaty places, 3 Embassies, a level 10 alliance and 100 days of peace |
| Cabinet | 5 new leaders · every minister at loyalty 85 | every minister at skill 5 | every minister at skill 5 and loyalty 90 |
| Currency | 50 nations' notes · 4 nations use your currency | 150 nations' notes | most trusted in the region, Highly Trusted, 4 users and 100 notes |
| Passport | 10 regions · 25 trade visas | 20 regions | 200 stamps, 20 regions, 10 full endorsements |
| Press | 100 days of reading in a row | 365 days in a row · 52 riddles | lead story 100 times |
| Certamen | 50 editions entered | 7 won | first three in all seven categories |
| Curiosities | | 600 achievements | 800 achievements · 1,000 achievements |

Left alone on purpose: Lawmaking, Founding, Espionage, the Games, the Museum, Research and Par Pari, which already have a
top that nobody or almost nobody holds, and the Anthem Studio, which has nothing to earn over time.

## The ranks

Twenty on top of The Open Book: 45,000, then every 1,000 up to 60,000, then 62,000, 64,000, 66,000 and 68,000. Nothing
below moves, so no nation's rank changes and neither `ACH_RANKS_VER` nor `RK_MARK_VER` goes up. The last rank answers the
first: *Unregistered* is "not yet in any ledger", and *The Ledger Itself* is the ledger.

About 2,700 prestige can no longer be earned by a nation founded today (the gifts for being here at 200 to 1,000 nations,
the first Moon colony, the seasons of Par Pari). What is left, about 68,300, still reaches the top. **The next ranks
need more achievements first**: the top rank should stay at least 500 below what a new nation can earn.

Each rank gives what a rank always gives: 10 land credits, 15 iron, 15 goods and a border for the nation card. Five of the
borders are new looks (`brass`, `moonlit`, `stampink`, `drawers`, `ledger`). The rest are looks the ladder already had,
each with a corner piece it had not worn.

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
need more achievements first**: the top rank should stay at least 500 below what a new nation can earn. (They came on
1 January 2027: see *The summit* below.)

Each rank gives what a rank always gives: 10 land credits, 15 iron, 15 goods and a border for the nation card. Five of the
borders are new looks (`brass`, `moonlit`, `stampink`, `drawers`, `ledger`). The rest are looks the ladder already had,
each with a corner piece it had not worn.

## The summit (1 January 2027)

The owner asked on 1 January 2027:

> Add more prestige ranks to the top end
>
> The chat icons should be moving gifs for these top end ones, shining

The names, thresholds, goals and looks are **my call**.

### Ten ranks, about light

| Prestige | Rank | Border |
|---|---|---|
| 69,000 | The Light Left On | `lantern`, a lamp nobody put out |
| 70,000 | Reflected Glory | `mirror`, silvered glass |
| 71,000 | Visible from the Moon | `earthrise`, the Earth from the Moon |
| 72,000 | The Daylight Saved | `daylight`, an hour of extra noon |
| 73,000 | The Northern Lights, Signed | `boreal`, a signed aurora |
| 74,000 | The Eclipse Postponed | `eclipsed`, the eclipse that waited |
| 75,000 | Brilliance, Certified | `certified`, cut and certified |
| 76,000 | A Star by Appointment | `namestar`, a star of your own |
| 77,000 | The Sun Asks First | `sunrise`, sunrise on request |
| 78,000 | Light, in Triplicate | `triplicate`, white, yellow and pink |

Nothing below moves, so neither `ACH_RANKS_VER` nor `RK_MARK_VER` goes up. Each has a border look of its own, because the
mark in the chat takes its colours from it. Each pays what every rank pays.

### The mark that shines

`rkMark` (`0170`) draws the mark beside a name in the region chat, the world chat, an alliance's channels and on the
Community Board. Below The Last Word it is the small diamond it was. From `RK_SHINE` up (The Last Word, at 22,200: the
owner's choice, so that it is seen from the first day) it is a cut stone on a star that turns, with a light that runs
across it and a sparkle: 68 of the 133 ranks. The border seen larger (Achievements, the list
of ranks) shows it as well, so that a player can see what is waiting.

- **Drawn, not a GIF.** It looks the same, stays sharp on every screen, needs no download, and stands still for a player
  who asked for less motion.
- **Cheap.** Only transforms and opacity move (a test holds it to that), so a long chat is not painted again for it.
  Measured with all 68 on one page: no work at all for the page while it is otherwise still, and up to 4 ms a frame, on a
  busy computer, while something else on it moves every frame. A chat of a hundred lines with the mark on every one draws
  as many frames a second as one with diamonds on a computer with a graphics card, and about half as many without one.
- **More or fewer ranks shine** by starting `RK_SHINE` at another border: one word in `0170`. The mark takes the colours of
  any look; a look too pale for a light page gets a stronger star (css/0120, `blank` and `argent`).

On the day it was made the furthest active nation stood at 29,245 prestige, and six had passed The Last Word.

### Twenty-two achievements to climb them by

Everything there was to earn paid 74,185, and some 71,300 of it was still open to a nation founded that day: room for two
or three more ranks at most. `game/parts/js/2027-01-09-summit-honours.js` holds 9 Prismatic and 13 Obsidian, 8,300 prestige,
where a count had been outrun or a category stopped short. Measured on the public records of the 420 nations active in the
last fortnight: 5,023 claims, 1,388 buildings, 73 cities, 46,612 of every resource, 62 Platinum, 23 Prismatic, 5 Obsidian.

| Category | Prismatic (200) | Obsidian (500) |
|---|---|---|
| Land | 5,000 claims | 7,000 hexes at once (the most there is) · 100 cities · 80 provinces added |
| Buildings | 1,000 standing · 25 at tier IV | 2,000 standing · 100 at tier IV |
| Economy | 50,000 of every resource | 200,000 of every resource · 1,000 trade deals |
| Exploration | 500 expeditions | 1,000 expeditions |
| War | top walls round 50 cities | |
| Cabinet | 10 new leaders | |
| Aviation | 365 days without a cancelled flight | 100 routes, those 365 days and every open region · 30 regions' stamps |
| Certamen | | won in all seven categories |
| Curiosities | 100 Platinum achievements | 40 Prismatic achievements · 12 Obsidian achievements |

| | Before | After |
|---|---|---|
| Achievements | 1,224 | 1,246 |
| Prismatic / Obsidian | 74 / 36 | 83 / 49 |
| Prestige in all | 74,185 | 82,485 |
| Ranks | 123 | 133 |
| Top rank | The Ledger Itself, 68,000 | Light, in Triplicate, 78,000 |

Of the 82,485, 2,835 is past for a nation founded today (the gifts at 200 to 1,000 nations, the retired flag competition,
the first colony on the Moon and station in the belt, two seasons of Par Pari, two more firsts), and up to 875 goes with a
region's computer nations once they are gone. The 78,775 left still reaches the top rank. The next ranks need more
achievements again.

**Tests**: `test/summit-honours.test.mjs`, `test/rank-ladder.test.mjs`, `test/rank-borders-e2e.mjs`.

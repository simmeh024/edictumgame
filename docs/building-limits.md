# The usual limits on buildings, and the Airport (28 December 2026)

## Why

Growth from buildings stopped dead at +40% and the economy at +20%. In the admin export of 24 December every nation above
500 million people was past both (the middle one had built +625% growth), so one more Housing Estate or Market Hall did
nothing at all, and the game never said so for growth.

## The rule

`softLim(sum, limit, doubling)` in `game/parts/js/0070-cities.js`:

| | counts in full up to | each doubling past it adds | 2× | 4× | 16× |
|---|---|---|---|---|---|
| Population growth (`GROW_LIM`, `GROW_DBL`) | +40% | +10% | +50% | +60% | +80% |
| Economy (`PROS_LIM`, `PROS_DBL`) | +20% | +5% | +25% | +30% | +40% |

- Below the limit nothing changed.
- The Grand Cathedral and the Colossus now count on top of the economy limit, like the Stock Exchange and Central Bank.
- The whole growth multiplier could reach ×1.6. That top now rises by what counts past +40% (`growTop`, kept as `gt` on a
  nation's effects, so the cabinet's, alliances', research's and finds' bonuses use it too).
- The daily rate still stops at `RATE_TOP` (0.29), under the ×1.35 a day that `firestore.rules` lets a save grow.
- A building's card says what one more counts for once the nation is past a limit (`limNote`), and the nation page lists
  growth from buildings under "What limits your output".

Tried on the 160 nations of the export that had played two days or more: a nation in the middle reaches 100 million on
day 21.5 instead of 22, 500 million on day 37 instead of 39 and a billion on day 45 instead of 49. Two other rules were
tried and dropped: a limit rising with population left every nation above 500 million gaining nothing from one more
Housing Estate, and counting the excess at a quarter up to twice the limit still left 69% of them there.

## The Airport

| | before | now |
|---|---|---|
| Opens at | 200 million | 35 million |
| Needs | nothing | a Railway Station and a Highways Office |
| Price as the game asks | 50 iron, 30 oil, 30 goods | 100 iron, 60 oil, 80 goods |
| Gives a day | 2 goods | 10 goods, for 1 oil |
| With the Night Flight Ban | 1 good | 5 goods |

Its upgrades follow its price, so they cost more too. The Space Port (50 million) now needs an Airport. Whatever a nation
has built already stays and works; the gates are only asked for when something new goes up.

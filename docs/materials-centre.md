# The Materials Laboratory

Since 31 December 2026. One building per nation that turns materials into Research Credits, for gold. It is meant for
large nations with more materials than they can use, and it is the most expensive climb in the game.

- Tier I: **Materials Laboratory**
- Tier II: **Materials Institute**, as Bulk Works or Fine Works
- Tier III: **National Materials Centre**, as Perpetual Works or Grand Experiment

Code: `game/parts/js/2026-12-31-materials-centre.js` (key `matlab`, its figures in `MTC`), its styles in
`game/parts/css/2026-12-31-materials-centre.css`, the server's half in `functions/research-rules.js` (`mtcLimit`,
`mtcSettle`). The two sets of figures are held together by a test.

## For players

It opens at 100 million people and needs a University and a research laboratory at work. It is in the Wealth group of a
city's Build tab. Its order and its switch are on the Research page, under *Available now*.

| | I | II | III |
| --- | --- | --- | --- |
| Materials | 1,000 timber, 600 iron, 400 oil, 600 goods | 2,500 food, 1,500 iron, 1,000 oil, 1,500 goods | 4,000 food, 2,500 iron, 2,000 oil, 3,000 goods |
| Gold | 10 | 20 | 40 |
| Gold for the five upgrades | 2, 4, 6, 8, 10 | 5, 8, 12, 16, 20 | 10, 16, 24, 36, 50 |
| Hours | 24 | 36 | 48 |
| Credits a day at most | 3, and 0.6 more an upgrade (6) | 8, and 1.2 more an upgrade (14) | 18, and 2.4 more an upgrade (30) |
| Running costs a day | 60 goods, 40 oil | 150 goods, 100 oil, 150 food | 400 goods, 300 oil, 300 food |
| With five upgrades | 90 goods, 60 oil | 225 goods, 150 oil, 225 food | 600 goods, 450 oil, 450 food |

The whole climb takes 297 gold bars. The upgrades' materials cost twice the usual rule (`CX_UG`), as for every building that unlocks from 50 million people (`UP_DEAR`, [building-prices.md](building-prices.md)): 30,600, 45,896 and 61,192 for the five steps of tier I, II and III. The last step of tier II and of tier III needs a Warehouse at tier 5, its last.

**One credit** takes 400 timber, 300 food, 200 iron, 150 goods or 100 oil at tier I. Tier II asks 20% less and tier III
40% less. **Bulk Works** makes timber and food a quarter cheaper still, **Fine Works** iron, oil and goods; tier III keeps
the line it came from. **Perpetual Works** raises the limit by 10 a day. The **Grand Experiment** makes 100 credits at
once, once a week, for 10 bars and the materials in the order's mix.

**Gold** burns with the credits: a bar for every 20. **The order** says how many credits a day to make from each material,
and how much of it always to keep. It runs while the player is away. Down at the least kept, it uses only what comes in;
out of gold, it works as fast as gold comes in. **The switch** stops it at once; it runs again three days after it is
turned back on.

The credits are flat: nothing that speeds up research raises them, and the laboratory's running costs do not cut them.

### Running costs

The owner picked these on 31 December 2026 from a list of 15.

- **What it costs:** the materials in the table every day, 10% more with each upgrade.
- **When:** from the first order on. An empty order costs the same; only turning it off stops the costs. A building that was
  never given an order waits, and costs nothing.
- **How they are paid:** straight from the stockpile, before the order takes its share, and also below what the player
  always keeps.
- **Not enough in store:** it works at half speed and uses up what comes in. After two days it turns itself off, and needs
  the same three days to start again. It is over the shortage once a full day of every material is there, or comes in
  by itself. A handful does not start the two days over.
- **The warning:** with three days of costs left, the bell shows it. The Almanac rings then, when they run out and when it
  turns itself off, by push too when the game is closed ("A building short of its running costs", on unless turned off).
- **The long run:** every full week without a stop raises the daily limit by 2%, up to 10%. A stop starts it over; half
  speed is no stop. An order for the whole limit grows with it, and with every upgrade.

## How it works

`n.mtc`, in the shared half of the record: `o` the order, `a` when that is the whole limit, `k` the least kept, `s` since
when it has run, `w` since when it is short, `off` when it was put off, `au` when it did that itself, `on` when it runs
again, `x` the last Grand Experiment, `f` what is made and not yet counted (under a hundredth), `t` made in all.

Nothing is scheduled. `mtcRun` works out the time between two moments piece by piece, from one change to the next (a
material down to its least or up to the storage limit, the gold gone, an upgrade finished, a week gone by, the running
costs unpaid, the restart). `stockNow`, `goldNow` and `rsBal` show the outcome as it goes, and the first commit hook
writes it into the record. What the storage limit would have thrown away goes into the works first.

`mtcAhead` runs the same sum a month ahead from the saved record, for the warnings. Its times stay put until the next save.

## Fair play

The server does not count materials, so it cannot check that they were used. It holds the credits instead (`rsSettle`):

- at most the daily limit of the building on record for the time since the save before, whatever the order says;
- nothing for the time the saved record has it off, and a restart no sooner than three days after that save;
- the long run counts from the saved record's own time (`s`), from the restart after a stop, or for a first order from the
  save before it;
- a Grand Experiment counts for 100 credits, only from that line, and once in seven days.

It cannot see whether the running costs were paid either, so half speed and turning itself off are the game's own.

This is why the building has a daily limit. Without one, a forged save could claim any number of credits.

`SAVE_BV` is 10 since this building: an older page would drop it ([old-pages.md](old-pages.md)).

## Tests

`test/materials-centre.test.mjs` (the prices, the run, the saves, the switch and the server's limits) and, in a browser,
`npm run test:materials-centre-page`.

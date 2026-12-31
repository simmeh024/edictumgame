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

The whole climb takes 297 gold bars. The upgrades' materials follow the usual rule (`CX_UG`, [building-prices.md](building-prices.md)).

**One credit** takes 400 timber, 300 food, 200 iron, 150 goods or 100 oil at tier I. Tier II asks 20% less and tier III
40% less. **Bulk Works** makes timber and food a quarter cheaper still, **Fine Works** iron, oil and goods; tier III keeps
the line it came from. **Perpetual Works** raises the limit by 10 a day. The **Grand Experiment** makes 100 credits at
once, once a week, for 10 bars and the materials in the order's mix.

**Gold** burns with the credits: a bar for every 20. **The order** says how many credits a day to make from each material,
and how much of it always to keep. It runs while the player is away. Down at the least kept, it uses only what comes in;
out of gold, it works as fast as gold comes in. **The switch** stops it at once; it runs again three days after it is
turned back on.

The credits are flat: nothing that speeds up research raises them, and the laboratory's running costs do not cut them.

## How it works

`n.mtc`, in the shared half of the record: `o` the order, `k` the least kept, `off` when it was put off, `on` when it runs
again, `x` the last Grand Experiment, `f` what is made and not yet counted (under a hundredth), `t` made in all.

Nothing is scheduled. `mtcRun` works out the time between two moments piece by piece, from one change to the next (a
material down to its least or up to the storage limit, the gold gone, an upgrade finished, the restart). `stockNow`,
`goldNow` and `rsBal` show the outcome as it goes, and the first commit hook writes it into the record. What the storage
limit would have thrown away goes into the works first.

## Fair play

The server does not count materials, so it cannot check that they were used. It holds the credits instead (`rsSettle`):

- at most the daily limit of the building on record for the time since the save before, whatever the order says;
- nothing for the time the saved record has it off, and a restart no sooner than three days after that save;
- a Grand Experiment counts for 100 credits, only from that line, and once in seven days.

This is why the building has a daily limit. Without one, a forged save could claim any number of credits.

`SAVE_BV` is 6 since this building: an older page would drop it ([old-pages.md](old-pages.md)).

## Tests

`test/materials-centre.test.mjs` (the prices, the run, the saves, the switch and the server's limits) and, in a browser,
`npm run test:materials-centre-page`.

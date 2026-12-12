# The Foreign Exchange Bureau at work: gold in the vault, tourists and migrants

12 December 2026. The owner picked ideas 4 and 21 of the list for tying the Foreign Exchange Bureau into more of the
game. Code: `game/parts/js/2026-12-12-fx-gold-and-travel.js` (and its stylesheet), `jobs/fx/engine.mjs` (the vault in
the daily job). Tests: `test/fx-vault.test.mjs` (in `test:fx`) and the page check `test/fx-vault-page.mjs`.

## The gold vault (idea 4)

- With a finished **Central Bank**, gold bars from the Treasury (`n.au`) can be put into its vault on the Bureau's page,
  and taken out again at any time. The vault is `n.cbv {v, t}` on the shared record: whole bars, at most **100**.
- Every **10 bars add a point of monetary credibility**, **10 points at most**. The daily job reads the vault
  (`vaultBars`, `vaultPts`) and adds the points to the monetary credibility factor, which is 10% of the prestige
  target, so a full vault moves the target by one point. Bars count only while a finished Central Bank stands among the
  nation's own cities (`hasCentralBank`); without one they wait in the vault and count for nothing.
- The game's `cuPolicySignal` adds the same points (`cuVaultPts`), so the Bureau's policy signal and the job agree; a
  test checks them to the decimal.
- A deposit or withdrawal goes into the Bureau's "Recent policy signals" journal.
- **Edicts about a missing gold reserve** now cost real bars when the vault holds some, by the choice made:
  - *fin-gold-bars* (the bars are painted iron): melting them into girders loses a quarter; buying more gold paint
    keeps the count, at the corruption the edict already asks.
  - *Gold Out, Cheese In*: leaving the gold in the minister's garden shed (the keep choice) loses a tenth.
  - *Now You See It*: the vanishing trick takes 40 bars, or 2 if the minister is given another week (the keep choice).
- The vault also shows on the gold card, on the Central Bank's building description and in How to play.

## Tourists and migrants (idea 21)

Both follow the day's published rate (`cuE`), which every player of the region reads, and are neutral before a
currency is rated. The game now loads the rates a few seconds after the start (and every ten minutes) instead of only
when a page that shows them opens.

- **Below a strength of 50** the currency is cheap for visitors. Tourists spend goods into the stockpile:
  `0.2 × weakness × (0.5 + Tourism/200) × the economy's size` a day, where weakness runs from 0 at strength 50 to 1 at
  0. It goes through `STOCK_ADDS` and shows in the goods breakdown. Statistics counts up to 60% more tourist arrivals.
- **Above 50** the currency draws migrants for its wages: up to **+8 appeal to migrants** at strength 100
  (`migAppeal`), which the migration model turns into arrivals. The Statistics page's migration tab shows the pull.
- The Bureau's page explains both under "Tourists and migrants".

## Numbers chosen without the owner

100 bars for a full vault, 10 bars a point, the three edicts' losses, 0.2 goods per unit of economy size at full
weakness, +60% tourist arrivals and +8 appeal at the extremes. Change them in `FXV_*` / `FXT_*` (and `VAULT_*` in the
engine, which must match).

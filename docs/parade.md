# Order a parade

Asked by the owner on 3 December 2026: an "Order a parade system, costs lots of food/oil and goods, depending on the
size of your nation", to be ordered once a week, to "boost morale and reduce fatigue". The share of a day's output
was settled at 30%, and the weariness it lifts at "40 at 100 and 60 if at 120, at 110 just do 50, round it down":
the nation has its vigour back.

Nothing of the kind existed before. Parades appeared only as flavour in edicts (`mil-parade`, `f2-victory-parade`,
`birthday-holiday`), and the two standing celebrations belong to other players: the Delegate's regional holiday
(`ASM_ORDERS.festival`, city mood +3 for every member, once a cycle) and the alliance festival (`AL_FEST`, the first
seven days of the month, for its host). In Edictum's own words the two numbers a parade moves are **city mood**
(`cxMood`, 0 to 100; a city under `STRIKE_AT` stops work) and **war weariness** (`n.wwy`, climbing `WW_DAY` a day
times the weight of the aims being fought for, falling `WW_PEACE` a day at peace, forcing peace at 100).

- **Game**: the block "Order a parade" at the end of `game/edictum.html`. No server part.
- **Record**: `n.pdk`, the week's clock, in the private half (`NX_KEYS.pdk` in `src/shim.js`, as the tax clocks are),
  and `n.pdb` `{v, u}`, the mood it is still giving, which stays shared because the region works out the mood of
  every nation's cities.
- **Tests**: `test/parade.test.mjs` (the sums, run by `npm run test:fx`) and `test/parade-page.mjs`
  (`npm run test:parade`, the card and the whole order on the running page, light and dark).

## Where it is

A decree on the Government page, in its own tab, **Government Actions**, after Laws (`GV_TABS` `actions`, drawn by
`gvActions`; the owner moved it there from the Overview on 3 December 2026). It is priced in `MD_COST` like the
others, so the Mandate card on the Overview lists it with its cost and sends a reader to that tab. The war office's
weariness card names it among the ways the number can come down, with a link to the tab; that list is now drawn at
peace as well, since what is left of weariness is a scar a new war starts from.

## What it costs

`PD_SHARE` (30%) of a day's **food**, **oil** and **goods**, read off `economy()`'s production for the nation rather
than off its budget, so a parade in a great nation costs a great deal and one in a small nation costs little.
`PD_MIN` is the floor, so a nation that makes almost nothing still pays for the bunting. It comes off the stockpile
the way a dam edict's `dmst` does, and a parade the stores cannot pay for is refused by name: no part payment and
nothing on credit. It also costs 2 mandate, the price of reassuring a minister (3 until the owner lowered it on
3 December 2026).

## What it gives

- **City mood** `PD_MOOD` (+8) in every city the nation founded and still holds, for `PD_DAYS` (3) days. It is added
  in `cxMood`, so unlike an edict's `wmb` it tells in peace as well as in war. A city held under occupation does not
  cheer for its occupier's parade.
- **War weariness**: `PD_WW` (40) points at once, and one more for every whole point past 100, which only an
  overrule can put there. So 40 at 100, 50 at 110 and 60 at the ceiling of 120, and never more than the nation
  carries. The parade also ends the overrule, since nobody needs holding in the war any longer: the room it borrowed
  goes back and the ceiling returns to 100.
- A little **happiness** and **culture** (`PD_FX`).

## The week

`PD_GAP`, seven days from the last one, on `n.pdk`. Against a climb of 4 a day for a single border war, one parade a
week roughly holds the line; it will not carry a nation through several wars of conquest, which is what the overrule
decree (`wwFight`) is priced for.

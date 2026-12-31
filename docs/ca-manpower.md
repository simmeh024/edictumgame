# Soldiers, manpower and crews

Operation Citadel Ares, part 1b (#803; ideas 4, 46, 478 and 479 in the private design document). Code:

- `functions/ca-crew-core.js`: the rules, with no imports;
- `game/lazy/cacrewcore.js`: the same rules as a lazy page, written from the core by `node tools/ca-crew-lazy.mjs`.
  Never edit it by hand: a test fails while the copy is not current;
- `game/lazy/cacrews.js`: what the Cities page shows (the soldiers on a base's card, the Soldiers and manpower section,
  the warning) and the order warning;
- `game/parts/js/2026-12-20-ca-manpower.js`: the stub, which loads the two lazy pages and adds the line to a base's card;
- `ecShape` in `game/parts/js/1220-first-steps.js`: the age pyramid's people year by year, which the Statistics page's
  pyramid and the manpower pool both read.

There is no op and no ledger entry: soldiers are counted from the units the army ledger holds, where the army record
places them (docs/ca-divisions.md), so there is nothing to seal. Nothing is written.

## Crews

Every unit has a crew. For counting soldiers one unit stands for a company or a battalion of 150 to 800 people (idea
479). From the config (part `ca1`; docs/ca-config.md), soldiers a unit, tier I, II, III and on (the last value for any
tier after the list):

| Branch | Units | Key | Tier I | Tier II | Tier III |
| --- | --- | --- | ---: | ---: | ---: |
| Infantry (small arms) | squads | `crew.infantry` | 800 | 700 | 600 |
| Tanks | tanks | `crew.tanks` | 200 | 175 | 150 |
| Artillery | guns | `crew.artillery` | 400 | 350 | 300 |

Tanks and guns need fewer soldiers than small arms, which pays back some of their dearer materials (docs/ca-economy.md
§ 5), and a higher tier needs fewer than a lower one. The config refuses a crew below 150 or above 800. Planes and ships
are not land units: they have no crew yet (part 2), so they count as units with no soldiers.

A battalion's soldiers are its units times its model's crew (`slotSoldiers`). Its wounded crew (`wc`, in the slot
record: docs/ca-divisions.md) are counted apart: they go back to the manpower pool and do not count against it (idea
465). Battles make them (#830, [docs/ca-losses.md](ca-losses.md)); after a day on the region's clock they are healed and
counted no more.

## Soldiers at a base

A base houses the soldiers of its divisions and of its reserve (idea 46). Its card, on the Cities page and on the map's
side panel, says so as a city's card says its people:

> **Fort Ardent** Camp · 46,000 soldiers
> Room for 70,000 in its Barracks blocks.

The second line is its room: what its Barracks blocks house at their level (`bb.room`, docs/ca-base-buildings.md), or
how many soldiers it holds beyond that, or that it has no Barracks blocks yet. The room is shown, not enforced: the
order form warns when an order would pass it (#819, [docs/ca-orders.md](ca-orders.md)), and still takes the order. Only the nation's own bases show
their soldiers; a foreign base's card shows none (what others learn of an army is part 3's intelligence).

Units no base holds (a nation with no base yet) are counted apart, as waiting for a base. Every unit the ledger holds is
counted once (`armySoldiers`, on the layout of `functions/ca-div-core.js`).

**The soldiers keep counting in their home cities** (idea 479). No person moves: a city's people, and so the nation's
population, are the same with an army or without one. The base only shows where the soldiers serve.

## The manpower pool

The pool is the people of fighting age times a mobilisation rate (ideas 4 and 479):

- **The people of fighting age** are those aged `manpower.ages` (18 to 40) on the nation's own age pyramid: the census's
  age shares spread year by year, each year scaled by its cohort factor from the echo of war (`ecShape`;
  docs/war-echo.md). So a war's thin years make a hollow class: a war 36 days ago (18 game years) means fewer recruits
  now.
- **The mobilisation rate** (`manpower.rate`) is 1% of them, and 3% with the Conscription policy.

The pool is `floor(people × fighting-age share × rate)` (`poolOf`), less the soldiers killed in battle whose
places have not filled again (`deadAt`, #830): half of them fill every 12 days on the region's clock. The section says how
many are missing.

For the economy sheet's typical nations (docs/ca-economy.md; 25% children and 15% retired, no war in their history),
with the army Muster Day gives them (docs/citadel-ares-spec.md § 1):

| Size | People | Brigades today | Mustered units | Soldiers | Pool | Of the pool | Pool with Conscription |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Young** | 16.9M | 48 | 48 | 28,800 | 54,950 | 52% | 164,852 |
| **Growing** | 32.7M | 67 | 67 | 40,400 | 106,324 | 38% | 318,974 |
| **Established** | 68.3M | 97 | 97 | 58,400 | 222,078 | 26% | 666,236 |
| **Large** | 132.5M | 135 | 135 | 81,000 | 430,826 | 19% | 1,292,478 |
| **Leading** | 370.9M | 226 | 226 | 135,800 | 1,205,988 | 11% | 3,617,965 |

`test/ca-manpower.test.mjs` works this table out again and fails when it is not current.

## The warning

The screen shows the pool only as a warning (idea 478), and nothing is ever refused for it:

- **The army has passed the pool**: the Soldiers and manpower section on the Cities page says so, with the soldiers,
  the pool and why it is that large (the rate, the fighting age, a hollow class, what Conscription would make it).
- **An order would pass the pool**: `cmpOrderWarn(units, onOrder)` (each `{model: count}`; `onOrder` is what is
  ordered and not in yet, which counts too) gives the warning in words, or
  `''`. The order form (#819, [docs/ca-orders.md](ca-orders.md)) shows it beside the order's price before it is placed. The order can still go.

`mpCheck(pool, used, add)` is the rule both use: `over` when the army after the order would be larger than the pool,
`was` when it already is.

## For the parts after it

- **#804 (upkeep, reserve and base morale, [docs/ca-upkeep.md](ca-upkeep.md))** counts soldiers with `armySoldiers(vals, cat, layout)`: in all, at each base
  and waiting, with the wounded apart. The server builds the catalogue as `DIV_CAT` (`functions/ca-divisions.js`) and the
  layout with `layoutOf`. A base's room is `bldEffects(vals, base).room` (`functions/ca-bld-core.js`).
- **#819 (orders)** shows `cmpOrderWarn(units, onOrder)` with the order's price and time, and warns when the base's soldiers, its
  orders under way included, would pass its Barracks blocks' room ([docs/ca-orders.md](ca-orders.md)).
- **#830 (losses)** writes the wounded into a battalion's `wc`, until `wh`, and the dead into the army record's `kd`; the
  count and the pool follow by themselves ([docs/ca-losses.md](ca-losses.md)).

## The gate

The stub draws, follows and fetches nothing unless `caHere('ca1')`: the Forbidden Reach while the switch is off. The
section carries `data-ca="ca1"`; the line on a base's card sits inside the base's own card, which is drawn only where
`ca1` is on. The suite `ca-dark` checks that a real region never fetches `cacrewcore` or `cacrews`.

## Reads and writes

| What | Reads | Writes |
| --- | --- | --- |
| Soldiers, room and the pool | none of their own: the army record and ledger head the divisions part follows, the nation's bases, the config | none |

## Tests

- `test/ca-manpower.test.mjs` (in `test:fx`): the config; crews by branch and tier; a battalion's and an army's soldiers,
  base by base, waiting and wounded; the fighting-age share, hollow classes included; the pool and Conscription; the
  order check; the typical nations' table; the lazy copy current; the card line, the section and the order warning in a
  sandbox; the nation's population the same with an army as without; the stub's gate.
- `test/ca-base-e2e.mjs` (`npm run test:ca-base`), section 11: the soldiers on the base's card and in the section, the
  population unchanged, and the warning when the army or an order passes the pool.
- `test/ca-dark-e2e.mjs`: a real region fetches neither lazy page and draws no section.

## Design choices awaiting the owner's sign-off

1. Crews: small arms 800, 700, 600; tanks 200, 175, 150; artillery 400, 350, 300 soldiers a unit at tiers I, II, III.
2. Fighting age 18 to 40.
3. Mobilisation rate 1% without Conscription, 3% with it; no other policy changes it.
4. The pool reads the nation's own age pyramid (the census's shares and the echo of war's cohorts), not a fixed share.
5. Wounded crew are counted apart and do not count against the pool.
6. A base's room is shown, with how far past it the base is, but not enforced: an order past it gets a warning (#819).
7. Only a nation's own bases show their soldiers; foreign bases show none.
8. The pool shows only when it is passed (the army, or an order): no gauge or number otherwise.
9. No op and no ledger entry: soldiers are counted, never stored.

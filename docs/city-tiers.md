# Tiers III and IV of the Production and Society buildings

31 December 2026. The owner asked: "give each Production and society building a T3 and T4, each cost gold to upgrade as a
gold sink and also the upgrade cost need to be expensive". A tier III stands on a tier II, so the thirteen buildings with a
tier II got both. The Harbour and the Map Room had a tier III and got a tier IV. The Airport had all four
(docs/air-routes.md, docs/world-gateway.md). Code: `game/parts/js/2026-12-31-city-tiers-three-four.js`. Tests:
`test/city-tiers.test.mjs` and `npm run test:city-tiers-page`.

The other 49 Production and Society buildings have no tier II, and 17 of those take no upgrades: they need those first.

## Gold

| Class (`T34_P`) | Buildings | Tier III | Tier IV |
|---|---|---|---|
| `big` | Factory, Market Hall, Hospital, Housing Estates, Theatre; Harbour (IV) | 5 + 4, 8, 15, 25, 38 = **95** | 20 + 6, 12, 20, 32, 48 = **138** |
| `mid` | Farm Estates, Sawmill | 4 + 3, 6, 10, 17, 25 = **65** | 12 + 5, 10, 16, 25, 37 = **105** |
| `low` | the six terrain specialties | 3 + 2, 4, 8, 12, 18 = **47** | 8 + 4, 8, 12, 19, 28 = **79** |
| `one` | Map Room (IV) | | 8 + 3, 6, 10, 16, 24 = **67** |

The first number is the retool, the rest its five upgrades. The Sovereign Port's 95 bars and the World Gateway's 138 were
the measure. Gold is never discounted, never waits in the construction queue, and comes back whole when a work is stopped.

## Materials

`mat` is the sum for the retool and for each upgrade, shared out by the building's own share (`T34`, `m`). The prices are
asked as they stand (`fix`, `steps`), and the cabinet's and research's discounts count.

| Class | Tier III: retool, then the upgrades | Tier IV |
|---|---|---|
| `big` | 4,500, then 1,000 to 3,900 | 7,000, then 1,800 to 6,300 |
| `mid` | 3,000, then 650 to 2,550 | 4,500, then 1,200 to 4,100 |
| `low` | 2,000, then 450 to 1,750 | 3,200, then 800 to 2,850 |
| `one` | | 5,500, then 1,300 to 4,300 |

No step asks for more than 3,000 of one material. A retool takes 32 hours at tier III and 48 at tier IV; upgrades take 2 and
2.5 times a tier I upgrade's time.

## What they do

- A line keeps its **key** from tier to tier, so everything that reads it (`tsLine`, `ct2LineOf`) goes on. At each retool the
  player may keep the line ("Your line now") or take another.
- **Output, growth, economy and army strength** start where gold at the tier below ended and double again: at tier III twice
  tier II's figures, at tier IV four times. Growth and the economy run into their usual limits (docs/building-limits.md).
- **What a line does beside that** rises a step a tier: `tierSp` (1 to 2 at tier II, 2 to 3, 3 to 4) for the civic lines,
  `tsStep` (1, 2, 3) for the terrain specialties. Their caps stay (oil and food spoilage 10%), but the Newsreel Cinema's
  goes from 35% to 42.5% and 50%.
- **Mood** starts 5 higher a tier, as the five upgrades before it gave. **Upkeep** rises by half of tier II's a tier.
- The Highland Institute made nothing at tier II; from tier III it makes goods.
- **Ocean Capital** (Harbour IV): its new upgrades count on top of tier III's five, for hauls (×4), reach and landings.
- **World Geographic Office** (Map Room IV): every expedition rolls +1, +2 at gold IV; a gold bar at a first find in Terra
  Incognita goes from 60% to certain.
- There are no pictures for these tiers yet: a card shows its tier II line's picture.

`SAVE_BV` went to 11: an older page would forget the gold on a work under way.

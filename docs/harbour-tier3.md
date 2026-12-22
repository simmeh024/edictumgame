# The Harbour's tier III (13 December 2026)

The owner asked for a third Harbour tier: two lines to retool to, gold on the price, and a retool for 1,000 goods,
2,500 food, 500 timber and 500 oil. From the idea list they picked line 11 (the Admiralty), line 13 (the Abyssal Yard)
and gold reading 3: the retool costs 5 gold bars, then the blocks cost 4, 8, 15, 25 and 38. That is 95 bars for the
whole climb. In the same conversation the landing parties' base reach went from 24 to 28 hexes and the limit from 60
to 70 (PR #1117). The Admiralty's bonus counts past that 70.

Code: `game/parts/js/2026-12-13-harbour-tier-three.js` holds the tier and the trench's Museum set. The rest sits where
each rule already lived: tiers and gold in 0070/0710/0720/0730, landings in 1060, the deep sea and the trench in
0320/0330. Tests: `test/harbour-tier3.test.mjs` (in `test:fx`) and the Admiralty and Abyssal Yard cases in
`landing-parties.test.mjs` and `deep-sea.test.mjs`. The page check is `npm run test:harbour-tier3-page`.

## The Sovereign Port

- **Offered when:** a Grand Port (any of its three lines) has all five tier II blocks done (gold II).
- **Retool:** 1,000 goods, 2,500 food, 500 timber and 500 oil, plus 5 gold bars, and 32 hours of work (36 until 22 December 2026).
  - `fix:1` means no material surcharge. The cabinet's and the government's discounts still apply to the materials
    and the time, as they do for every work.
  - Gold is never discounted.
  - 2,500 food needs stores of at least 2,500. A Warehouse at level 2 gives 2,800. When the stores are too small, the
    row says to build or upgrade Warehouses.
- **Blocks:** grey III to gold III. Each takes twice as long as at tier I, and the gold goes 4, 8, 15, 25 and 38 bars.
  Their materials were 3 times a tier I block's; since 22 December 2026 each has its own price, with 800 to 2,705 food
  and 150 to 950 oil (docs/building-prices.md). The gold block needs stores of at least 2,705 food.
- **Gold in the construction queue:** gold never waits there. A tier III block starts only when the crew is free, and
  only one at a time. There is no "Plan all up to gold".
- **Stopping:** a stopped retool gives back half its materials and every gold bar. A stopped block gives back its
  materials as before, plus all its gold.
- **Output:** each line makes food +8 and goods +8 a day, doubling by gold III.
- **Elsewhere:** a tier III Harbour counts as gold, and as a Grand Port, wherever those count.

## The Admiralty (line 11)

- **Reach:** its landing parties sail 2 hexes past the 70-hex limit for each block, so 80 at gold III.
- **Hostile landings:** they reach 2 hexes further for each block (30 → 40 at gold III) and take 3 hexes instead of 2.
- **Peaceful landings:** they take 4 hexes instead of 3.
- **Speed:** every voyage from it is 20% quicker.
- **Navy:** it counts as a navy for all the nation's Harbours: +12 hexes for landings and +15 for salvage ships.
- **Defence:** hostile landings within 6 hexes of the city meet defenders 25% the stronger.
- **Shore Battery:** a Shore Battery in an Admiralty city covers 8 hexes instead of 6.
- **Salvage:** its own salvage ship hauls ×2. Its salvage reach stays a Grand Port's.
- **Saved records:** a landing from an Admiralty carries `adm:1`, so every viewer's cleaner allows its extra hexes and
  its 85-hex distance.

## The Abyssal Yard (line 13)

- **Haul:** its salvage ships haul ×3, rising 0.1 a block to ×3.5 at gold III.
- **Reach:** 95 hexes (a gold Salvage Port's) plus 4 a block, so 115 at gold III, plus 15 with a navy.
- **Ships:** three ships, with three home ports on the ship card.
- **Early warning:** its lookouts see deep-sea finds an hour before they appear. A Salvage Port's see them 30 minutes
  ahead.
- **The trench:** only its ships go there.
  - The trench is a new band 13 to 15 hexes from land, past the abyss.
  - Its lanes are numbered from 56 (`DS_TR_K0` = 8 shelf lanes + 48 deep lanes at most), so no existing deep-sea
    find moved.
  - It holds three new kinds: a sunken treasure fleet (armada), black smokers and a leviathan's fall.
- **Gold from the trench:** a trench haul can bring a gold bar.
  - The chance rises with the Harbour's tier: 25%, 30%, 40% and 60%.
  - A legendary haul brings two bars.
- **Museum set:** "Treasures of the Trench" holds six curios, from trench hauls only.
  - The set gives culture +1 and science +1, and the title "the Trench Diver".
  - It gives no land credits.

## Chosen without the owner

These were the idea list's starred rules. The build needed them, so they went in as defaults:

- 1: the retool needs gold II.
- 4: gold is never discounted.
- 5: gold is refunded in full.
- 6: gold blocks never wait in the queue.
- 7: food +8 and goods +8 for both lines.
- 8: the trench curio set has no land credits.
- 10: the gold-bar odds above.

Also chosen without the owner: the Admiralty's numbers (2 a block, 3 and 4 hexes, 20%, 25%, 6 and 8 hexes) and the
Abyssal Yard's (×3 → ×3.5, +4 a block, three ships, one hour). The statistics page counts tier III Harbours in a new
"Tier III" column.

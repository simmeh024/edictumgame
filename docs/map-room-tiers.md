# The Map Room's tiers II and III

14 December 2026. The owner asked for the Map Room to go to tier II and then tier III. Each retool offers two lines, every
line must boost expeditions, and the tier III gold is one or two bars a step. The ideas were in
`map-room-tiers-ideas.md` (11, 12, 13 and 14). Code: `game/parts/js/2026-12-14-map-room-tiers.js`. Terra Incognita's
kinds and sites are seeded with every other site in `0110-expeditions-and-discoveries.js` (`TI_KINDS`).

## The tiers

| | Tier II: Royal Chart House | Tier III: Imperial Atlas Office |
|---|---|---|
| From | a gold Map Room | a gold II Chart House |
| Price | 500 food, 72 timber, 120 goods, 20 iron (surcharge included; the usual cabinet discount) | 2,500 food, 600 goods, 300 timber, 150 iron, 150 oil, no surcharge (`fix`), **2 gold** |
| Time | 16 h | 32 h |
| Blocks | 2× a tier I block's materials, 1.5× its time | 3× and 2×, with **1, 1, 1, 2, 2 gold** |
| Every line | goods +2 a day, science +1 on opening | goods +4 a day, science +2 on opening |

That is nine gold bars for the whole climb. Gold is never discounted, never waits in the construction queue, and is
refunded in full on a stop, as for the Harbour's tier III. A tier III Map Room keeps its tier II line in full: the
settled record carries `l2`, which `tierSettle` writes and `cxBldExtras` keeps only at tier III. Old maps at the
outfitters counts a tier II or III Map Room as five blocks, so its requirements stay met.

## The lines

* **Cartographers' Office** (II). Every expedition rolls +1 from grey II, +2 from blue II and +3 at gold II (an
  `EXP_MODS` hook). Kept at +3 at tier III.
* **Survey Bureau** (II). A surveyor scouts any site the maps show, for 10 goods and with no team. After 15 minutes the
  next expedition there rolls +2 (+3 at gold II), and that expedition uses the survey up. One survey can stand at a
  time, one more for each block from green II, and five at gold II. Record `n.xsv [{s, d}]`.
* **Expedition Office** (III). Standing orders: while every team is out, *Plan next* on a rumour queues a trip
  (`n.xso [{s, at}]`). When a report is heard (`hearReport`), the first trip that can go sets out with that team,
  dated from when the team got home (or when it was planned, if later, and never after now). It is paid from the
  stores as they stand. A trip short of food or oil waits; one that can no longer go at all (out of reach, someone
  else's land) is struck out. The report's notes say which. One trip a team can wait, one more a team for each block
  from green III, and five a team at gold III (15 at most).
* **Bureau of Terra Incognita** (III). Six kinds of far place, two of each (12 a region, seeded after every other site
  so no index moves), at difficulty 19 to 21. Only a nation with this line sees them (`mrTiSeen`), until somebody finds
  one. The retool shows the first kind and each block one more. Finds work as at any lost place: the first find brings
  the effects, stock, curio and naming. The nation's own first find at each place also has a chance of a gold bar: 20%,
  plus 8% for each block (60% at gold III), from the expedition's own seed. A remarkable find brings two bars. Record
  `n.xtg [site]`: the places the chance was had. The curios make a new Museum set, *Treasures of Terra Incognita*
  (title *the Cartographer Royal*).

## Records

`xsv`, `xso` and `xtg` are cleaned on load (`NORM_HOOKS`) and kept in the private half (`src/shim.js` `NX_KEYS`).
All three go when the nation moves region (`0190`), since sites are a region's own. The server needs no change: it
knows neither tiers nor sites.

## Tests

* `test/map-room-tiers.test.mjs` (in `test:fx`): prices and gold, quotes, `l2`, each line's rules, standing orders
  at a report, Terra Incognita's kinds, chance and gold, the Museum set, and the records.
* `test/map-room-tiers-page.mjs` (`npm run test:map-room-tiers-page`, after `python build.py`): both retools from the
  city drawer, a survey sent and used, the tier III price with gold, the line kept, standing orders through a heard
  report, Terra Incognita shown block by block and a remarkable find there, and Help.

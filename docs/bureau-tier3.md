# The bureau's tier III

Added 16 December 2026. The owner asked: "lets add tier III buildings to the inteligence bureau, give me ideas for 2
choices for each building, each upgrade costs gold bars and materials", and then "Build as proposed".

The code is in `game/parts/js/2026-12-16-bureau-tier-three.js` (with its styles in
`game/parts/css/2026-12-16-bureau-tier-three.css`). The Bureau's own part, `game/parts/js/0220-round-9.js`, has small
hooks that file fills in (`buT3Row`, `buT3Norm`, `cvNextAt`, `cvOpExtra`, `agTopLv` and the rest), each doing nothing
until tier III is there.

## How it works

A department with all five tier II blocks can be refitted to tier III, once and for good, as one of two lines. Five
more blocks follow (grey III to gold III), one job in training at a time, as at the outfitters' tier III.

| | Gold bars | Materials | Hours |
|---|---|---|---|
| Refit | 4 | 10 times the department's base | 18 |
| Grey III to gold III | 1, 1, 2, 2, 3 | 6 times the tier I block | 2, 4, 6, 10, 16 |
| Station Chief's office | 30 | 300 goods, 150 food | 24 |

That is 13 bars a department and 78 for all six, plus 30 for the office. Tier III needs a Secret Police Headquarters
in one of the nation's cities. The dearest prices (the Consular Service's refit at 450 goods, and most gold III
blocks, such as the Sleeper Network's 432 timber) are more than a bare stockpile of 400 holds: the panel says so and
points to a Warehouse. Cancelling a job gives back its materials and its gold.

Purple III and gold III are a land credit each: the bureau pays 36 in all (`BU_CR_MAX`), up from 24.

## The lines

| Department | Tier III | Line | What it does |
|---|---|---|---|
| Safe houses | Sleeper Network | Sleeper Cells | The wait between operations 15 minutes shorter a block. At gold III a second operation can wait ready (a bank of two, refilled one a wait). |
| | | Front Companies | Operations 8% cheaper in materials a block. At gold III one operation a day costs no materials (marked `fr`). |
| Training school | Spy College | Legends | Grey III opens level 6 (40 experience), purple III level 7 (60). Green, blue and gold III add 1 experience a mission each. |
| | | Cross-Training | An agent outside its specialty gets +1 a block; at gold III the specialist's full +6. |
| Forgery lab | Shadow Mint | Gilders | A counterfeiting operation that succeeds unseen brings a gold bar on 6% a block, 40% at gold III (rolled on the operation's id, marked `au`). |
| | | Plan Room | Stolen plans usable 1 day longer a block (12 days at gold III); at gold III each plan is good for two buildings. |
| Listening post | Signals Directorate | Cipher Room | Foreign gathering intelligence against the nation 3 less likely to succeed a block. Blue III and gold III each allow one more classified topic. |
| | | Wiretaps | After a successful gather the file on that nation is read live for 12 hours a block. At gold III it also lists the operations that nation ran in the last 4 days. |
| Recruitment office | Personnel Directorate | Field Network | One more agent at blue III and at gold III. Grey, green and purple III each make every agent on home duty (up to three) 1 better at defence. |
| | | Defectors' Desk | Turning a captured agent 4 likelier a block (at most 90%). At gold III the turned agent also works for the captor for 7 days, at its own level. |
| Diplomatic cover | Consular Service | Honorary Consuls | +2 a block on swaying an Assembly vote. At gold III a sway reaches three computer nations instead of two. |
| | | Diplomatic Immunity | An exposed agent comes straight home on 10% a block (rolled on the operation's id, marked `im`). At gold III the nation's agents cannot be turned. |

**Station Chief.** With all six departments refitted to tier III, the office can be opened. The player then appoints
one agent on its card: it gets +4 on every operation it runs. The post changes hands once a week, and a defector cannot
hold it.

## The record

All of it is on the nation's shared record, so a foreign service reads its target's Cipher Room, Field Network and
Diplomatic Immunity from there:

- `bl3` {department: line} and `bu3` {department: blocks 1 to 5, `chief`: 1};
- the training job `buw` carries `x: 3` and `g`, the bars paid (`u: 0` and `ln` for a refit, `k: 'chief'` for the
  office); `bul` likewise;
- `bch` {i, g, t}: the agent appointed chief (its slot and generation) and when;
- `agd`: the defectors working for the nation, in roster slots 10 and 11, which no recruit reaches (at most 9 agents:
  3, 1 for a Foreign Intelligence Service, 3 from the recruitment office and 2 from the Field Network);
- operations carry `im`, `au` and `fr`.

## The Assembly's server

A sway's roll is made on the server (`functions/civic.js`, op `sway`). `swayBureau` reads the member's Honorary
Consuls blocks and whether it has a Station Chief from its saved record, and `swayExtra` turns that into what the sway
may take: the bonus's cap rises from 14 by 2 a block and 4 for a chief, and gold III reaches a third computer nation.
The engine's `asmSwayPick` takes that count (two unless told three), and `asmSways` counts up to three nations a
sway. `functions/assembly-engine.js` is built from the game's parts: run `node tools/build-civic.mjs` after changing
them.

## Tests

- `test/bureau-tier3.test.mjs` (in `test:fx`): prices, credits, training, loading, every line's effect, the Station
  Chief, the panel, How to play, and the server's `swayBureau` and `swayExtra`.
- `test/bureau-tier3-page.mjs` (`npm run test:bureau-tier3-page`): the Intelligence page in local mode, with
  screenshots in `test/out/bu3-*.png`.
- `test/bureau-tier2.test.mjs` now expects 36 credits in all.

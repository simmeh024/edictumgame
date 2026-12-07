# The echo of war

A war leaves a gap in a nation's births. The children who were never born grow up, and a generation later they have fewer
children of their own, so a second, smaller gap shows. Two generations on there is a fainter third one. A baby boom after
a peace echoes the same way. Demographers call this the echo of war, or the echo effect. Edictum now models it, keeps it
in each nation's record, and shows it in places where players can spot it.

The owner's list of 25 ideas (7 December 2026) is in `echo-of-war-ideas.md` in the working folder. This change builds the
picks: 1, 2, 3, 5, 7, 8, 9, 14, 18, 21, 22 and 24. The code is in `game/edictum.html`, in the section "the echo of war (7
December 2026)", and in `functions/stats-births.js`. The tests are in `test/war-echo.test.mjs`.

## Time

A game year is `YEAR_MS`, two real days (timescale A from the list). One game year is one row of the age pyramid and one
slot of the births ledger (`ecSlot(t) = floor(t / YEAR_MS)`). Parents are about 27 game years old, so a war's echo arrives
about 54 real days after it. A player's first echoes will show in mid-January 2027. The computer nations' old wars (below)
make the pattern visible from day one.

## The model

Each game year's births are measured against a nation that never fought (1.0). This is the year's cohort factor, C = F × P.

| part | what it is | numbers |
|---|---|---|
| F, the year itself | each war that year cuts births, and a boom follows a peace | `EC_CUT` 0.3 fewer per war, weighted by the war's `k` (1 unless set); never below `EC_FLOOR` 0.4. After a war of `EC_BOOM_MIN` (12 h) or longer, a boom of `EC_BOOM` +15% that fades over `EC_BOOM_Y` 1.5 game years |
| P, the parents | the cohorts born 21–33 years earlier (`EC_PAR_LO`, `EC_PAR_HI`), weighted on a bell curve around 27 (`EC_PAR_C`, sd 2.5) | `P = 1 − EC_DAMP × (1 − weighted mean)`, `EC_DAMP` 0.7 |

Because P comes from earlier cohorts, the echo comes out of the model itself. Nothing schedules it. The damping stands for
a known effect: members of a small generation find work and room more easily and have a few more children each, so every
echo is fainter than the one before. One four-year war 60 game years ago gives about 0.70 in the war years, a dip below
0.95 one generation later, and a smaller dip again two generations later.

`ecCohorts(x, now)` works this out for 80 years (`EC_N`). Results are cached in a WeakMap for 10 minutes per nation.

### Births and deaths

The game's population is still logistic. The Population tab's census rows (`vitalRows`, `popEst`) now split the same
natural change differently. Births are the nation's usual births (deaths, plus the growth of a nation at peace) times this
moment's factor, `ecBirthFactor`. Deaths are what is left, so births minus deaths still equals the growth shown everywhere
else. A nation no war ever touched (C exactly 1) keeps the old split, unchanged.

### The peace boom speeds growth (idea 5)

`growthSnap` multiplies the growth rate `pr` by 1 + the boom, never above `RATE_TOP` (0.29). The fair-play audit checks
`RATE_MAX` 0.3, so a boom can never trip it.

### The hollow classes (idea 14)

A small cohort at call-up age (18–21, `EC_CALL`) weakens the army a little. `ecArmy` multiplies `armyMult` by
`max(0.94, 1 − 0.25 × (1 − H))` under conscription, or by `max(0.97, 1 − 0.1 × (1 − H))` without it, where H is the call-up
years' mean C. Conscripts in the army's sums shrink by H too (`ecConscripts`). The Army tab lists "Call-up years (a hollow
class)" as its own factor. This can only lower an army, and the referee checks the saved `army`, so a client can't gain
from it. Computer nations and records with no war (`ecHasWars`) skip the whole check.

## The births ledger (ideas 2 and 3)

The ledger is `n.bl`, in the shared half of the record:

```
bl = { s: the slot of its first entry,
       f: [each year's C, per mille, integers 0–3000],
       b: [each year's births, thousands],
       k: how many years at its start were filled in from the war history instead of counted,
       w: [the wars it remembers, the last 16: {a, b (0 while it goes on), nm, id}],
       t: when it was last brought up to date }
```

A commit hook (`ecRecord`) keeps the ledger current. The first time, it fills the past from the war history (n.wrp, n.wst,
n.wh, and the player's own wars still on) and from the population history (`n.hist`, then backwards at about 8% a day,
which is a young nation's growth). Years that ended before the last update keep their C for good. A war's scar therefore
outlives the war reports (`WR3_KEEP`) that recorded it. The ledger keeps 80 years. A NORM hook cleans it (lengths, ranges,
16 wars). A full ledger is about 1.5 KB of the record's JSON, and the rules' 750 KB cap is far away.

## Where it shows

- **Statistics › Population › Age pyramid** (ideas 1 and 7): 80 one-year rows instead of the old smooth bands, over a
  dashed outline of an even history. Each notch gets a number and a line underneath, such as "Born during the War with
  Calenland: 30% fewer" or "Children of the war's missing generation, now 27: an echo". Clicking a number or its line
  highlights those years, and the choice survives a redraw. "Coming:" lines name echoes still ahead. A war's year group
  is measured on the whole cohort (C). An echo's is measured on the parents' share (P) alone, so a new war in the same
  years is not counted as the echo.
- **Statistics › Population › Births each year** (idea 8): a bar for each year (paler where estimated), with the war years
  shaded and a dashed band where the echo is due.
- **War reports** (idea 9): each report gives the births lost and when their echo is due. A report keeps `bl` (the births
  lost, in millions) when the war closes (`wr3Close`).
- **Army tab**: the call-up years factor (above).

## Computer nations' old wars (idea 21)

`ecLore()` gives each region two old wars between its founding computer nations, chosen by a hash of the region id. One is
a great war 33–35 game years before `NPC_EPOCH`, lasting 4–6 years, with weight 1.5. The other is smaller, 14–16 years
before, lasting 3–4 years, with weight 1.2. Each is named "the War of …" from 20 names. Their pyramids show the scars, the
echo and the great war's echo of an echo. Computer nations' populations and armies are not touched.

## Six edicts (idea 18)

`EC_ISSUES` are follow-up edicts (`fo`), never drawn at random (`nr`). They are pushed after every other edict, so no
existing edict number moves. They arrive through `n.chain` with the enemy's name (`{NB}`). `ecDue` sends each one at most
once per war (`n.ech.k`) and at least 12 hours apart (`EC_GAP`).

| edict | when |
|---|---|
| The Boom Babies (`ec-boom-babies`) | 3 h to 2 days after a war of 12 h or more ends |
| The Missing Men (`ec-missing-men`) | 1–4 days after a war of 3 days or more (or 1 day that cost 1% of the people) |
| The Empty Classrooms (`ec-classrooms`) | the war's children at school age, 6–10 game years on, when C ≤ 0.92 |
| The Demographer's Warning (`ec-warning`) | 15–18 game years on, when a dip among the parents lies ahead |
| The Hollow Class (`ec-hollow`) | the war's children at call-up age, 18–21 game years on |
| Echo Boom (`ec-echo-boom`) | the boom's children having children, 24–30 game years on |

The browser test suites set `EDICTUM_NO_SNAIL`, which keeps these edicts away just as it does for the story edicts.

## The Demographer honours (idea 22)

Click an echo's number on a pyramid to spot it (`ecSpot`, which saves the time in `n.dmg`):

| honour | for | |
|---|---|---|
| Demographer (bronze) | an echo on your own pyramid | `dmg.o` |
| Reading the Generations (silver) | an echo on another nation's pyramid | `dmg.x` |
| Grandchildren of the War (gold) | an echo of an echo, the second dip two generations on | `dmg.e` |

The computer nations' old wars mean all three can be earned now.

## Admin portal › Statistics › Births (idea 24)

`functions/stats-births.js` reads each record's ledger (`rowBirths`, stored on the nation row as `bt`). `birthsSummary`
adds the ledgers up year by year for a region or the world: births, mean C, nations counted (and how many estimated), and
nations at war. The tab draws births with the war years marked, lists the echoes the numbers show, and has a table and a
CSV button.

## Choices made without the owner

- Timescale A (2-day game year), as suggested on the list.
- Light coupling: births follow the echo, but total growth is still the logistic model. Only the peace boom changes the
  growth rate itself, so the numbers on other pages hardly move.
- The gold honour is an echo of an echo (anyone can find one on a computer nation now), not "the region's first".
- Hollow classes lower an army by at most 6% (3% without conscription).

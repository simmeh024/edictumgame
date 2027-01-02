# Fading nations (dormant decay)

Built 29 November 2026 from the owner's request: "dormant countries should be brought down to 100 days instead of 250
and slowly lose land, population should revolt and other nations could take over these lands without war". The owner
picked all 23 ideas. Shortened on 8 December 2026 from the owner's "Lower the 100 day counter to 50": Dormant came at
100 days and now comes at 50, and the stages before it moved up with it (Neglected 30 → 25, Unrest 50 → 35, its shift
±15 → ±7, the letters 21/45/90 → 21/30/45). The code is in `game/edictum.html` (the numbers and the clock in the
dormant section, "Round 9 (E): dormant nations"; the rest in "dormant decay", the last section before the start, and a
few lines in `territory()`),
`functions/fade-rules.js` (the same numbers and clock for the server), the referee (`functions/index.js`),
`functions/free-cities.js`, `functions/alliances.js`, `functions/admin.js`, `functions/home.js`, `functions/war-rules.js`
and `jobs/fx/engine.mjs` (the peace wait below) and the mail job (`jobs/mail/run.mjs`, `functions/mail-core.js`). It is tested in `test/dormant-decay.test.mjs` (in `test:fx`) and
`test/dormant-decay-e2e.mjs` (`test:dormant`, a CI browser suite).

## The clock

A nation's clock runs from its last save: the record's `updatedAt` in the game, the server's `ts` on the server. A
holiday (`n.away`) does not count, and an admin's hold (`fadeHold/{uid}.u`) counts as being seen until it ends.

| Stage | When | What happens |
| --- | --- | --- |
| Quiet | 14 days | Its coasts take peaceful landings (landing parties, as before). A peace offer it leaves unanswered takes effect in 16 hours, not 24. |
| Neglected | 25 days | Its outer land lapses. Neighbours may take over its border hexes without a war. Its wars end, its trade deals lapse, it leaves its alliances, and nobody may declare war on it. |
| Unrest | 35 days, ±7 | A city breaks away every 5 days. A happy nation with civil rights holds out up to 7 days longer, a harsh one up to 7 days less, so the first city goes between day 28 and day 42: never before Neglected, always before Dormant. |
| Dormant | 50 days (30 for a nation played on fewer than 3 days) | It leaves the map, as before, and its cities with it. |

What becomes of its army under Citadel Ares, stage by stage, is in [ca-quit.md](ca-quit.md) (#851).

**Soft start.** The clock began on `FADE.epoch`, 30 November 2026, for everyone. A nation already idle then counts from
that day, so nothing was lost overnight when the rules came in. The old 250 days still apply where they come sooner.
The first nations are therefore Neglected (their land starts to lapse) on 25 December 2026, the first are in Unrest on
4 January 2027 (a harsh nation's first city may go from 28 December), and the first sleep under the new rule on
19 January 2027. A nation played on fewer than 3 days still sleeps after 30 days, so the first of those sleep on
30 December 2026, as before. (With the 100 days these dates were 30 December, 19 January and 10 March.)
The browser test moves the epoch back with `EDICTUM_FADE_EPOCH` (server) and `window.EDICTUM_FADE_EPOCH` (pages).

"Played on fewer than 3 days" means the last save came within 3 days of the founding, and the nation never slept and
woke before.

## The land

**What lapses.** `fadePlan` lists the nation's claims and its own conquests. It leaves out the capital, the two rings
round it and its cities. Hexes go province by province, the province whose seat is farthest from the capital first.
Within a province (or without provinces) the farthest hexes go first. From day 25, `max(1, ceil(1.5% of them))` lapse
each day, so by the long sleep on day 50 about 38% of them (25 days' worth) have gone, and the rest goes with the sleep.
(With the 100 days all of them were gone by about day 97.) `FADE.rate` stays at 1.5%: on 8 December 2026 the owner
chose to keep the pace as it is rather than speed it up (issue #782), so most of a sleeper's outer land goes with the
sleep, not before it. Every viewer works this out from the same record and clock. Nothing is written for the sleeper.

**`territory()`.** Every territory call takes the hexes whose turn has come from `fadeLapFor`, which is memoised by each
fading nation's count. A record keeps every hex its nation ever claimed, those it has lost since included, so a turn
coming is not a lapse yet: `territory()` plays it as an event in its place in time, and the hex goes only from the fading
nation that holds it at that moment. A hex it had claimed is nobody's then; one it had taken in war goes back to the
nation it was taken from. Land another nation had claimed first, taken in war or bought from it stays where it is, and a
claim made on a hex while the fading nation held it never counts. `T.fade.lap` names the hexes that did lapse. The key
includes each fading nation's count.

Until 25 December 2026 the first day's lapses set aside every claim, conquest and land deal from before them, so land
the neighbours had long held went blank under them, with its land credits back. Tested in
`test/fading-land.test.mjs`, with games drawn by lot: a lapse changes no hex the fading nation did not hold.

**First pick.** For 2 days after a hex lapses, only nations whose land touches the fading nation (its land or what it
let lapse) may claim it (`fadeDibs`, a `claimOk` wrapper). The claim sequence says why a hex waits.

**Half price.** A new claim on no man's land gets `lp`, the nation it lapsed from (a commit hook). In `claimsUsed`,
every second claim held with a valid `lp` costs nothing. `fadeLpOk` believes an `lp` when that nation's plan, its past
fades (`n.fade[].h`) or its sleep bears it out, or when its record is gone. The same hook adds some of the people who
lived there (half the countryside's share per hex, at most 0.25 million) through the people ramp (`ppRampAdd`, kind `nml`).

**Taking over.** A hex the neglected nation still holds can be taken over without a war. It must be beside your land,
outside its heartland (2 hexes round the capital) and not a city. It costs a land credit (`fadeTakeOf` in `claimsUsed`)
and counts against the daily conquest cap. The referee's `abandon` with `k: 'fade'` checks the clock and seals the hex
as `w: '~fade'`. `territory()` takes that from the sealed defender without a war, as it takes `~abandoned`. The taker
keeps the hex after its old holder lets the claim lapse or drops it on coming back, and nobody else's later claim on
it counts (`fadeTk`). The sleeper gets a push notification at most every 20 hours (`fadeNote/{uid}`).

## Cities and people

**Revolts.** The first game in the region to see one is due asks the referee: `fc` with `k: 'revolt'`. The server
counts the nation's revolts since its clock's base and checks that the next is due (`revoltsDue`). It never lets the
capital go (the record's first city). It writes a free city with `k: 'revolt'`, a title (`ti`, such as "Free Republic
of"), its old nation's flag with the colours turned round (`fl`), and 30 goodwill towards that nation. The sleeper is
told by push. The game picks the smallest city first, then the farthest.

**At the long sleep its cities go with it.** Until 31 December 2026 the capital and up to 12 cities stayed behind as
settlements, which landed on whoever claimed the hex or had won it in war. Players complained that they kept getting
the cities of nations long gone, and the owner had them stopped ([people.md](people.md)). Only the land is left, open to
anyone. A nation that wakes begins its land anew, with a new capital (`dormWake`).

**Old hex numbers.** A nation that was last saved before the map was widened (19 November 2026, map version 4) still has
its cities on the old hex numbers. Every page moves them as it reads the record (`remapFront`), and since 30 December 2026
the server does too (`functions/map-old.js`, `citiesNow`), for revolts. Before that, the first
nations to sleep left 95 settlements on the wrong hexes, 61 of them at sea (VIT-COLF5, VIT-RJPT6).

**Land taken from a sleeper.** Land another nation took from it in war before it slept stays with that nation, as land
taken in war, also after the sleeper wakes (its own land then begins anew). `territory()` judges such a conquest by the
sleeper's record (`sleptWins`): the referee's seal names the sleeper, a war covered it, and the sleeper had not won the
hex back since. A claim another nation makes once the hex lies open still counts, and no nation's own land grows onto
such a hex (`shut` in `grow`), so a neighbour ends no smaller for it. Until 30 December 2026 the conquest was passed
over, because the nation it was taken from was no longer on the map, and the land went blank: about 1,980 hexes of 29
nations on the first day nations slept (reported by The Wandering Isles). Claims those nations made meanwhile on their
own captured hexes stand and cost no land credit (`T.again`). Tested in `test/slept-land.test.mjs`.

**Land it had sold or handed over.** A hand-over is on the giver's record alone (`n.bx`), so land bought or received
from a sleeper went blank in the same way. Since 31 December 2026 `readConquests()` also reads what the nations asleep
now had given away, and `sleptWins` judges it like a conquest: by the sleeper's own record. When the nation wakes,
`dormWake()` keeps two things of the land it had: its hand-overs, and in the entry of that sleep (`n.dorm`: `z` when it
fell asleep, `w` a short list of the hexes others won or got, with when it had first claimed or won them). Without those
the land would go blank again on waking. Land others had handed to it before it slept does not come back with it.

**A nation that leaves the region.** When a nation moves to another region or is deleted, no record of it is left here.
A sealed conquest from it still stands while nobody else holds the hex (`leftHere`). Land it had sold cannot be known
any more, and goes blank.

## Coming back

The first save after 25 days or more marks the return (`n.fadeP {a, b}`). `fadeBackDue` then works out, once, what
happened as of the return. It first asks the server itself which of the nation's cities broke away and whether an admin
holds its clock (`fadeServer`: one small document for each city but the capital, and the hold); without an answer it
waits and asks again after half a minute. Until 31 December 2026 it went by the lists on the page, and the first of
those can be the copy the browser kept from before the nation went quiet: a city that had broken away then stayed on the
record. What happens:

- claims and conquests that lapsed, or that a neighbour took over, leave the record, and so do the cities that broke
  away. A hex it had lost before it went quiet stays on the record (`fadeLost`): the nation that took or bought it holds
  it by that;
- wars move to `wh`, and deals and a legacy alliance end;
- the people who left go (`ppLose`, held to a fifth a day);
- `n.fade` keeps `{a, b, z, pd, h, r, p, d}`.

The game then opens the "While you were away" page (`fadeback`). For 7 days every second hex of its own lapsed land
that it claims back costs nothing. Waking from the long sleep also writes an `n.fade` entry (`s: 1`), so claims others
made on its old land stay half price. A war declared before a return no longer counts (`wakeFence`).

What any absence of half a day or more does (automatic claims, the days without new attacks, war weariness) is in
[coming-back.md](coming-back.md).

## Everyone else

- The map fades a fading nation's colour and puts "Neglected · last seen N days ago" under its name. No man's land is
  hatched, more densely while neighbours have first pick. A returning nation's land that is still free is outlined.
- The side panel explains a fading nation's hex (lapsed so far, next lapse, revolts, when it sleeps) and offers the
  take-over. The hover tip names the stage.
- The Region page's Land office lists fading nations, with the free hexes and the next lapse.
- A fading nation's page says so. Your Nation page lists your times away.
- The bell tells neighbours when a nation turns Neglected, and nearby players when a city breaks away. The Daily
  Dispatch reports Neglected nations, provinces drifting away and breakaway cities. The Region's happenings list
  revolts and take-overs.
- The alliances' daily tally lets go of a member neglected for 25 days (`x: 'quiet'`). A leader away for 7 days
  already handed over.
- Battles, sieges and hostile landings against a neglected nation are refused (`why: 'fade'`).

## Peace with a nation that has stopped playing

Added 1 December 2026. A peace offer the other side leaves unanswered takes effect on its own, and the side that owes
the answer is given less time the further it has faded, because there is nobody there to answer:

| Stage | Hours to answer |
| --- | --- |
| Still being played | 24 (was 30 before this) |
| Quiet | 16 |
| Neglected | 8 |
| Unrest | 1 |
| Dormant | 0 — the peace takes effect as the offer is made |

It is the stage of the side that **owes the answer** that counts, never the offerer's: a nation that offered peace and
then stopped playing does not shorten its opponent's 24 hours. In practice Quiet is the stage that bites, since a
neglected nation's wars have already ended and nobody may declare war on it; the rest of the ladder is there so the
rule holds wherever a war outlives the stage (a hold released, a war declared before the fade).

The figures live in three places that are held equal by the tests: `PEACE_WAIT_H` and `peaceWaitMs()` in
`game/edictum.html` (beside `PEACE_AUTO_MS`), in `functions/war-rules.js` (the referee passes the foe's stage to
`warOf`; whoever is asking counts as active, since they are playing that moment) and in `jobs/fx/engine.mjs` (the
daily currency run passes `warsOf` a stage per nation, from the records and the admins' holds read once). The game
tells the wait that actually applied rather than a fixed figure, so the letter about a peace that came by itself reads
"within 16 hours" for a quiet nation and leaves the words out altogether when there was no wait at all. Tested in
`test/peace-timeout.test.mjs`, `test/war-round-two.test.mjs` and `test/fx.test.mjs`.

## Warnings, holds, counts

- **Mail** (`jobs/mail/run.mjs` step 5, kind `away`): at 21, 30 and 45 days (`FADE.warn`), only the latest due, once
  per absence (`mailAccounts/<uid>.fw`). The three letters go in that order: before the land lapses (day 25), before
  the cities break away (day 35) and the last call before the sleep (day 50).
- **Admin › Fading nations** (`adminConsole` `fading`, `fadeHold`): every region's nations idle 21 days or more, with
  stage and sleep date. A hold for 7 to 90 days, or a release, goes in the audit log.
- **Counts of a region's active nations** (the game's `RSTAT`, `functions/home.js`) use `dormSince(now)`: 50 days once
  the soft start is over (from 19 January 2027), 250 before.

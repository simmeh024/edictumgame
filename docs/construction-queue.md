# The construction queue and One Month at the Chancery

Built on 30 November 2026 from the community survey. **Loose Rock** suggested the construction queue: plan a nation's
works ahead instead of coming back for each one.

- The game: `game/edictum.html`, the section "the construction queue" (after the city actions) and "One Month at the
  Chancery" (after `clubCompare`).
- The server: `functions/build-rules.js` (the queue's rules on every save, called from `functions/civic.js`),
  `functions/shop-core.js` and `functions/shop.js` (the founder days), `functions/admin.js` (`founderDays`),
  `functions/stats-queue.js` (statistics).
- Tests: `test/build-queue.test.mjs` (in `test:fx`), `test/build-queue-page.mjs` (`npm run test:build-queue`, a CI
  browser suite), and two tests at the end of `test/shop-backend.test.mjs` (`npm run test:shop-backend`).

## How the queue works

Every city has **three crews**, each on one work at a time, as before:

| Crew | Works | Record (in `n.cities[]`) |
|---|---|---|
| Builders | new buildings | `c.b[]` entries `{k, s, d, p}`; waiting ones have `s` later than now |
| Upgrade crew | a building's coloured upgrades, or its retool | `b.uu {u, s, d, p}` under way, `b.uq [{u, s, d, p, q}]` waiting; `b.tu` a retool |
| Masons | walls | `c.wu {l, s, d, p}` under way, `c.wq [...]` waiting |

A work ordered while its crew is busy **waits in the nation's one queue** (the Chancery's construction ledger). Up to
**5** works may wait, for every nation (`BQ_BASE`). New buildings, upgrades and wall levels share that room. Works under way do not count. The old limit of three
waiting buildings per city is gone (`C3_QMAX` stays defined but is no longer used).

**Times are set when a work is ordered.** A waiting work gets its start and end then (`s`, `d`): it starts when its crew is
next free, after the works ahead of it in the same crew, and an upgrade no sooner than its building is up. Nothing has to
run when it starts. The game already counts any work whose end has passed as done, so the queue goes on while the player is
away and other players read the same record. **There is no scheduled function.** Every change times the city's crews again
(`bqChain`): taking a work out, reordering, starting something at once, stopping a work.

**Folding.** `cxBldExtras(b, at)` and `cxCityExtras(c, at)` read `uq`/`wq` by the clock: the work under way reads as
`uu`/`wu`, finished ones count in `ug`/`wl`. Asked with `at === true` they return the record as it is (`normCities` and
`ensureCities` do, so nothing is lost before it is written in). The first save after a work finishes writes it in: the
completions hook settles every block and level finished since the last save, announces them (one toast for many, after an
absence), and counts those that came through the queue (`q: 1`) in `n.bqs.d`. The tick saves when a queued work finished
(`bqDue`), so the bell hears of it.

**Build duration is fixed when ordered**, with the cabinet, mayor, road and matters the nation has then. Working it out
again at the start would need something to run at that moment, which is what an offline queue cannot have.

## Materials: reserved, refunded once

- **Paying at the order is the reservation.** The materials leave the stockpile and the price is kept on the work (`p`).
  Starting it deducts nothing, so nothing is paid twice. The panel shows what the waiting works hold ("Reserved: …").
- **A waiting work taken out returns all of `p`**, once: the work leaves the record in the same save. Stopping a work
  under way keeps the old rule (half back), and the question before it names the waiting works that come out with it.
- Refunds keep to the stockpile's limit, as every refund in the game does. The panel warns before taking a work out when
  the stockpile could not take it all back. (A refund past the limit would let the queue store materials beyond it.)

## Dependencies and works that can no longer go ahead

- An upgrade waits for its building and its block below; a wall level for the level below. The panel says so ("Waits for
  …"), and the arrows will not move a work above what it needs.
- Taking out a work that others wait on asks first, naming them; they come out too, all refunded. Stopping a building,
  an upgrade or the walls under way takes out the works queued after them, all refunded. Demolishing a building takes out
  its queued upgrades. Abandoning a city refunds everything waiting in it.
- **The sweep** (a commit hook, after every other): a waiting work that left the record without the player taking it out
  (its city razed or handed over in a war, its building gone) comes out with all it cost, and so does one in a city the
  nation does not hold now (occupied or lost). One notice says so for all of them, in the bell (`n.bqn`) and in a toast.
  Nothing blocks the rest of the queue.
- Retools cannot be queued.

## One room for everyone

- The Chancery Club held **eight** works until **24 December 2026**. The owner then made it five for every nation, member
  or not: queue room is one of the six things the Shop and the Club never touch (`docs/shop.md` › Fair play, finding C1).
  `BQ_CLUB`, `bqCapAt`, `bqClub` and the catalogue's `vip.queue` went with it.
- Members who had six to eight works waiting keep them all: `bqSettle` never takes out a work that the saved record had
  waiting. Nothing new joins until fewer than five wait; works can still be taken out and reordered. The panel says so.
- A page opened before the change may still offer a member eight places. The server holds the save to five: the newest new
  works come out, with all they cost back in the stockpile, and the page is told.
- A nation at five reads one quiet line in the panel ("The ledger is full: 5 works wait. The next to start makes
  room."). Nothing here mentions the Club.

## The server's checks (`functions/build-rules.js`)

`bqSettle(n, before, now, savedAt, cap)` runs in `settleSave` on every save, by the server's clock, for the cities the
saved record already had. It holds **the queue: the works waiting at the server's time**. Works under way stay the game's,
as they were before the queue (browser tests finish running builds early to skip time, and an older build may too):

- a new waiting work takes at least its building's hours times `BQ_MIN_K` (0.1, below every speed-up together;
  `BQ_QUICK_MS` for one of a nation's first three buildings), and an upgrade or wall level follows the one below it;
- a work the saved record had waiting keeps its length (reordering moves start and end together);
- a new or moved waiting work does not overlap the one ahead of it in its crew: it starts when that one ends;
- no more works wait than the room allows. Past it, the newest new
  works come out with their cost added back to the stockpile; works already waiting stay.

The game applies a correction to the work with that id whether it thinks it finished or not, and saves again only when
something changed, so a correction can never start a save loop (CI caught one in the first version, which also checked
running builds).

It answers what it changed (`x`: works taken out, `f`: works retimed) and the game does the same (`edictum:saved`,
`detail.bq`). `BQ_B` (each building's hours) is generated from the game: `node test/lib-buildings.mjs` prints it, and
`test/build-queue.test.mjs` fails when they differ.

**Known limit.** The stockpile, and works already under way, stay the game's to count, as before this feature: the server
checks the queue's room and its waiting works' times, not a nation's materials or its running builds. A tampered client
could still edit its stockpile or a running build, as it could before; it cannot queue past its room, or shorten or
overlap a waiting work.

Concurrent sessions are covered by the existing save revision (`save_conflict`: "Another device saved this nation").

## Firestore cost

- No new collection for the queue, no scheduled function, no extra write: the works live in the city records that are
  saved anyway. A save reads nothing more for it (until 24 December 2026 it read `shop/<uid>` when more than five waited).
- The panel, the timeline and the checks work on the record the page already holds.
- Statistics ride on the nightly and on-demand statistics count, which reads every nation already.

## Statistics and administration

- **Statistics › Content › Construction queue** (`functions/stats-queue.js`): nations using it, the average and spread of
  queue lengths, works added, done, taken out by players and stopped by events, materials held
  on average, and queues timed oddly (a start more than 30 days on, a work longer than 8 days, or backwards).
- **A player's page** lists the nation's works under way and waiting, with what each holds, its times and the counts.

## Balancing notes

- The queue lets crews keep working while a player is away. New buildings already could (three per city before); the real
  change is upgrades and walls, which had no queue.
- Five works nationally is fewer than three per city for a nation with two or more busy cities. Queues saved before this
  change are kept as they were (a save may not add while over the room).
- Each city still runs one work per crew, so a long absence cannot run more works at once than before. Over two days away,
  a city can finish what its crews would have done with a player present: expect a little more progress from players who
  plan ahead, most of it in upgrades.
- Durations are fixed at the order: a mayor appointed later does not speed up a waiting work, and a mayor dismissed does not
  slow it down.

## One Month at the Chancery

The Founder's Package includes **thirty days of Chancery Club membership** (`founder.clubDays`), the same Club as a paid
one. They are never a subscription: nothing renews and nothing more is charged.

- **Given once per founder.** `settle` (`functions/shop.js`) writes `shopPrize/<uid>.fd` (when) once the founder owns the
  package and an admin has switched the gift on (`shopMeta/fdays {on, at, by}`). A key that exists is never written again,
  so a notification Paddle sends again, a second run or a player checking back give nothing more. `fdr: 1` marks a founder
  who bought before the switch: their game shows the letter "A Gift from the Chancery" once (`n.fdl`), and the bell keeps
  it for a fortnight.
- **Counted only while the package is owned.** `entitlement()` (`functions/shop-core.js`) places the thirty days behind
  every membership already paid, granted or won, like a won month. A refunded package takes them back.
- **A subscription that renews would only pay for the same days again**, so its member keeps the days **banked**
  (`shop.fd.bank`: they begin when the subscription stops). The member may instead use them now: the shop step `fduse` asks
  Paddle to bill the next payment thirty days later (`PATCH /subscriptions/{id}` with `next_billed_at` and
  `proration_billing_mode: do_not_bill`, nothing else) and the days fill the time between. It is asked once
  (`shopPrize.fdu {at, sub, from, to, st}`, written before Paddle is called and removed if Paddle refuses). Recurring
  billing is never changed without the player's own request.
- **Existing founders** (Admin › Shop › One Month at the Chancery, op `founderDays`): a **dry run** lists every founder from
  the purchases themselves (`shopTx`, single and in baskets) and the Founders' Wall, who has the days, who would get them
  and whose would be banked. The **run** switches the gift on for good and settles up to 25 founders a call (run it again
  for the next batch), writing each outcome to `shopFd/<uid> {at, ok, err, bank, by}` and an `adminAudit` entry per run. The
  page counts founders, given, pending, banked, used, failed, and founders who paid for the Club after their days.

**Before deploying:** review the migration's dry run on staging, then production. Nothing is given until the run is used.
Moving a payment (`next_billed_at`) should be tried once in Paddle's sandbox before the first live use.

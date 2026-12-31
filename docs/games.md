# The Meridian Games

One week long, from Monday 00:00 UTC, in every region. Week 0 began on 5 January 2026 (`GAMES_EPOCH`). This page records
the parts decided from 31 December 2026 on; the rounds before it are described in the headers of their parts:
`game/parts/js/0080-cabinet.js` (the Games and round two), `0140-round-3.js` and `2026-12-11-games-fun.js` (round four).

Rules only change from a week that has not begun, by a gate (`GAMES_V2` … `GAMES_V5`). A week that is under way or over
keeps the rules it had.

## Bid strength

A bid's strength grows with the nation and is capped by `gmBidCap(week)`. From week 52 (`GM_BID_V`, 4 January 2027) the cap
is high enough that no bid reaches it: large nations' bids all stood at the old cap of 600, so raising one did nothing
(VIT-NUYVO, PR 1479).

## Settled once (from week 53, 11 January 2027)

The owner's pick 18 of the ideas of 31 December 2026.

Before, every page worked out each week's host and podiums again from the nations' records whenever it showed them. A
nation that left the region, or a rule that changed, could move a result that players had already seen.

From `GAMES_V5` the server settles each region's week once and keeps it in `gamesWk/<region>_<week>`:

| Field | What | Written |
| --- | --- | --- |
| `o` | who hosts (and with whom), the events, the host's swap, the novelty event | once the week has begun |
| `r` | every team's place in every event, who stayed away, the tricks, the Underdog medal | once the week is over |
| `at`, `ra` | when each was written | with it |

- **The job:** `gamesSettle` in `functions/games-settle.js`, on Mondays (UTC) every five minutes from 00:02. It starts 90
  seconds after the week turns, so the last saves are in. It loads one region at a time into the packed game
  (`functions/exile-world.js`, the page's own script), so there is one set of rules. The largest regions go first. A run
  starts no region after 390 seconds; the next run goes on where it stopped. A region that fails is logged and tried again
  by the next run. What is written is never written again. Regions without players are skipped.
- **The maps:** the packed game takes every region's map from the site's build (`tools/exile-source.mjs`), which each
  deploy makes just before. Without a build newer than the game's source it carries Cloudspine's alone and generates the
  others, which works but takes longer.
- **The page:** `game/parts/js/2027-01-05-games-settled.js` packs and reads both texts, so the format lives in one place.
  A page asks for a week when it shows it or has something to claim from it: every minute in the first three hours after a
  week turns, then every ten minutes, and after a day every hour.
- **While it waits:** nothing is claimed from the week and the Games page says the judges are adding up the scores.
  24 hours after the week turned (`GWK_WAIT`) a page without an answer works the week out itself, as before.
- **Names:** a nation that has left since keeps the name it had. One that is still there shows its present name and flag.
- **Not settled:** weeks before 53, weeks more than 12 back, a game without the server, and the Forbidden Reach.
- **Access:** everyone may read `gamesWk`; only the server writes it.

If a stored week is wrong, delete its document (or only `r`) in the Firebase console: the job settles it again on a Monday,
for the week just over and the week under way only.

## Hosting together (bids from week 53)

The owner's pick 5.

- Two allied players can host together. Alliances of every kind count. Each makes its own bid; one asks the other on the
  Games page, and the other agrees there. Both must be done before the week begins.
- The two bids count as one, with their strengths added. The stronger bid leads: the Games are held in its capital, with
  its national sport, mascot and swap.
- They share what one host gets: 4 home points each in every event (half of `HOST_BONUS`), half of what hosting brings
  and costs, and half of each stake back.
- Either can end the agreement until the week begins. Leaving the alliance does not end it.
- On the bid: `co` (the other's id) and `ct` (when). Only two bids that name each other count (`g5Pairs`).

## For small nations (from week 53)

The owner's pick 17.

- **The Underdog medal:** one a week, among the player teams in the smaller half of all teams by population. It goes to
  the team whose average place in the week's events is furthest above its place by population. It takes at least four
  teams, and a team above its size. It brings 1.5 happiness and does not count in the medal table (`games.ud`).
- **Personal bests:** a team's best score in each event (`games.pb`: `{event: [score, week, the best before it]}`).
  Beating one brings 0.5 happiness, for at most two events a week. The first week counts in the weeks still in the
  nation's record. A best set last week is not shown until the player has seen the ceremony.

Neither pays land credits.

## Tests

- `test/games-settled.test.mjs`: a week packed by the server and read by a page later on; waiting and claiming.
- `test/games-settle-job.test.mjs`: what is due and what the job writes.
- `test/games-round5.test.mjs`: joint bids, the Underdog medal, personal bests.
- `test/games-round5.mjs` (browser): all of it on the page, on a desktop and a phone.
- `test/rules.test.mjs`: who may read and write `gamesWk`.

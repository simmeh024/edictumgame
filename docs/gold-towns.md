# Gold towns on the road (29 December 2026)

A player wrote that their boomtown needed nine days to its next deposit, longer than it would dig there, and asked
whether mandate or mined gold could speed it up. The owner chose ideas 1 to 6 and 11 of twelve. Gold towns themselves
(7 December 2026) are described at the head of their section in
`game/parts/js/1210-admin-portal-diplomatic-relations-page.js`; everything here is in that section too.

**The numbers are proposals that went in as shown to the owner in the list of ideas**, except where marked *mine*.

| | Rule | Where |
| --- | --- | --- |
| 1 | An hour a hex for the first 24 hexes of a trip, then 15 minutes a hex; half along the nation's own roads, as before. 216 hexes: 3 days, not 9 | `gtRoad`, `gtTravel` |
| 2 | 2 mandate (before the laws, as any decree) halves the time left, once a trip | `gtHaste`, `gtHurry`, `MD_COST.gtSpeed` |
| 3 | Gold halves the time left too, once a trip: half the bars the town digs more by it, whole bars, at least 1 | the same |
| 4 | By itself a town goes where it digs the most, not to the nearest | `gtFore`, `gtSpots`, `gtOwn` |
| 5 | Every trip shows its hexes, time on the road, days of digging, bars and oil before it is chosen | `gtTrip` |
| 6 | A town still digging can be sent on early | `gtSend(id, cell, true)` |
| 11 | The prospectors' hunch reaches 5 days, not 2, once a town is on its last 5 days or waits | `gtSees`, `gtHunch` |

What follows from them, all *mine*:

- **Towns already on the road** arrive by the quicker road from the next save (`gtDue`, in `gtTick`). A town that should
  have been there by now arrives now, so no bar is counted for a time that has passed. The minute timer saves it.
- **Whole bars decide.** Two deposits that give as many whole bars count as equal, and the nearer one wins. Otherwise a
  town would burn hundreds of oil for a tenth of a bar.
- **Half a bar at least.** A town does not set off by itself for less than half a bar. It waits instead, eating nothing.
  The player may still send it.
- **Oil.** The best deposit is often farther, and asks more oil. A town goes to the best one its oil reaches, and stays
  put only when it can reach none.
- **Gold only where it gains.** The hurry with gold is left out when the time saved digs no more than it costs. On a
  short trip that is always so.
- **Leaving early** gives up the gold left behind, and the deposit does not count for old hands or Old Prospector. It
  takes a second click everywhere, and a deposit's own hex offers it only when that deposit gives more.
- **The price of gold cannot be a rate an hour.** A deposit runs out by the clock, so a day saved is worth what the town
  digs in a day: 0.5 to 3 bars. The 1 bar for 4 hours of the gold sink ideas would ask 27 bars for a gain of 7.

A hurry is `hm: 1` (mandate) or `hg: 1` (gold) on the town's last leg, beside the new arrival `a`. A page from before
this change drops the two marks when it saves but keeps the arrival, so nothing a player paid for is lost. The server
does not check gold towns, as before.

Tests: `test/gold-town.test.mjs` (quick) and `npm run test:gold-town-page`.

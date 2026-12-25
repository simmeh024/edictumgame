# Picking many hexes at once

Since 24 December 2026 (the owner: "add a mode for the hex map to quickly pick multiple hexes"; picked: brush sizes,
filling holes, undo after a claim, the brush in land deals).

| Where | What the brush does | Most |
| --- | --- | --- |
| World map › **Claim** | *Block* is the land office as before. 1, 7 or 19 hexes: each click adds free land to a choice that is claimed with one button | the land credits, and the room under the 7,000 hexes |
| World map › **Plan** | 1 hex as before; 7 or 19 at a time | 48 (`MP_PLAN_MAX`) |
| The map of a **land deal** | 1 hex as before; 7 or 19 at a time, on the side of the nation whose hex was clicked. Capitals, cities and the sites of wonders are left out | 40 a side (`LD_RULES.hexes`) |

- Clicking a hex that is chosen takes the brush's hexes out. In Claim, hexes that joined the land only through them go
  too, so what is chosen can always be claimed as it is.
- Within a click the order does not matter: `joined()` finds one in which each hex joins the nation's land, a harbour's
  shore or an earlier hex, which is what `mpClaimSequence` asks. Hexes that join nothing are left out, and the panel says
  how many.
- **Fill the holes in your land** (Claim and Plan): free land closed in by the nation's own land, whatever its size, and
  gaps of at most 12 hexes (`NOOK`) closed in by its land and the sea. Land another nation could reach is never a hole. The
  smallest are filled first, whole ones only while the credits last. Lakes yield nothing, so they have their own button.
- **Undo** stands in the notice of every claim the player makes (not of credits spent automatically), for the ten seconds
  or more the notice stays. It releases that claim (`releaseClaims`, so the 24-hour release's rules hold: land a team
  needed stays, automatic spending goes off). A plan claimed is a draft again.
- On a phone the sheet stays as it is while hexes are chosen in Claim: folded, its handle counts them (`mapxTitle`), and open,
  the button to claim stands right under the brush.
- While hexes are chosen in Claim, new credits are not spent automatically. The choice lasts until the page is reloaded.

The code: `game/lazy/pickmany.js` (the tool with its undo, fetched once the map is open with credits to spend, a plan or a
land deal) and `game/parts/js/2026-12-24-pick-many.js` (only the hooks, since `game.js` is nearly full). Tests: `test/pick-many.test.mjs`,
`test/pick-many-page.mjs`.

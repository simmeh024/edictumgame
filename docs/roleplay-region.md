# The roleplay region: signing up (2 January 2027)

**The Crownlands [RP]** (id `storiedrealms`, `soon`, in `game/parts/js/0010-known-world.js`) is the region for strict roleplay. The
owner set its rules on 2 January 2027; it opens on **1 February 2027**. Until then players sign up. **Signing up moves
nobody**: the move, the reset and the staff's tools below are not built yet.

Server: `functions/roleplay.js` (ops on `civic` and `adminConsole`; no new Cloud Function). Game:
`game/parts/js/2027-01-12-roleplay.js` (the bar and the window) and `2027-01-12-roleplay-admin.js` (the portal's page).

## The owner's rules, as the window tells them

- The region is connected to the world like any other; the one difference is that strict roleplay is enforced.
- A nation that moves there is reset. The player keeps achievements, museum, passport stamps and what they had unlocked.
- Achievements give 50% of their land credits there.
- Moderators and admins can warn a player who does not join in, move them out, or ban them.
- A player may move back to their original region at any time; their nation is then reset again.

## What is built

- **The bar** tops every tab of the player's own Nation page, the World page and the Great Map, until 1 February 2027 00:00 UTC (`RPS_OPEN`; the server's
  `RP_OPEN` refuses later sign-ups). Not in the observer's and "View as player" tabs, and not for a fallen nation.
- **The window** lists the rules and takes the sign-up, with the promise to tick first. A signed-up player sees since when,
  and can take it back. The words of the promise are version `RP_PROMISE`: raise it when they change.
- **The record** is `rpSignup/{uid} {t, v, nm, reg}`, read and written by the server only, deleted with the account. The
  browser keeps its own player's answer (`edictum.rps`) and asks again after twelve hours (`RPS_TTL`).
- **World › Roleplay sign-ups** in the portal, for admins: how many, in the last day and week, by day, by region, and who.
  The count is of everyone; the rest is of the newest 3,000 (`RP_LIST`).

## Before the region opens

Only an admin opens it, in Region control: the Frontier Orchestrator (`functions/efo.js`) leaves it out, so it never opens the
region by itself and never sends newcomers there, and it cannot be the region new visitors start in.

The move the World page makes today (`moveTo`) keeps laws, treasury, people and history, which goes against the rules
above. **Do not open the region in Region control before its own move is built**: the reset both ways, half the land
credits, and the staff's warning and moving out.

Tests: `test/roleplay.test.mjs` (quick) and `test/roleplay-e2e.mjs` (`npm run test:roleplay`).

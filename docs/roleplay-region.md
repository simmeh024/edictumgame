# The roleplay region: signing up, moving in and out, the staff (2 January 2027)

**The Crownlands [RP]** (id `storiedrealms`, `soon`, in `game/parts/js/0010-known-world.js`) is the region for strict roleplay. The
owner set its rules on 2 January 2027; it opens on **1 February 2027**, when an admin opens it in Region control. Until then
players sign up. Nobody is moved automatically: a player moves themself, on the World page.

| Part | Server | Game |
| --- | --- | --- |
| Signing up | `functions/roleplay.js` | `2027-01-12-roleplay.js`, portal `2027-01-12-roleplay-admin.js` |
| Moving in and out | `functions/roleplay-move.js`, asked by `settleSave` in `functions/civic.js` | `2027-01-13-roleplay-move.js` |
| Half the land credits, kept unlocks | | `2027-01-13-roleplay-land.js` (eager) |
| The staff | `rpList`, `rpAct` in `functions/roleplay-move.js`, on `adminConsole` | `2027-01-13-roleplay-staff.js` |

No new Cloud Function: everything runs on `civic` and `adminConsole`.

## The owner's rules

- The region is connected to the world like any other; the one difference is that strict roleplay is enforced.
- A nation that moves there is reset, and reset again when it moves back. A player may move back at any time.
- Achievements give 50% of their land credits there; so do the museum and the passport. It counts for what was earned before
  the move and after it, and back home they count in full again.
- Moderators and admins can warn a player who does not join in, move them out, or ban them from the region.

### What starts again, and what stays

The same both ways, and when the staff move a player out.

- **Starts again:** people (5 million), cities, buildings, land, provinces, treasury and materials; laws, budget, cabinet,
  elections; research and the laboratory; the Moon, space and the asteroid belt; wars, alliances, treaties, trade, embassies,
  air routes, the Council seat; stories, the Chronicle, Games medals, the tutorial; progress towards achievements not earned.
- **Stays:** achievements and rank; the museum; the passport; everything unlocked in Customise; name, flag and look (the
  player may change them as they found); shop purchases, the Club, Par Pari, letters, settings, staff roles; the record of
  gifts already received, so that none is given twice.

`RP_KEEP` and `RP_LOOK` in `functions/roleplay-move.js` are that list, field by field. **A field added to the nation later resets
unless it is added there.** Unlocks that came from something reset (a building, a story, letters) are kept by name in
`n.rpu`; what is paid for (the shop, the Club) is never in it, because its owner has it anyway.

## How a move works

1. **`rpMove`** (the player) or **`rpAct`** `out`/`ban` (staff). One transaction files the old nation in Recently dissolved
   (`gone/`, how `rp`, 8 days), writes what stays on a ticket (`rpTicket/{uid}`), marks `mod/{uid}` with `removed` and the
   ticket's name (`rp`), and deletes the nation's five records. Wars, forces, alliance, treaties, borders, ventures, gateway
   and Council are then cleared as for any nation that is gone (`rpClear`).
2. **The founding.** Every browser of the player finds the mark, loads in the other region, asks for the ticket (`rpTicket`) and
   opens the founding page filled in from it. `rpmCarry` puts what stays on the new nation, and `n.rp.k` names the ticket. The
   save uses the ticket up (`rpGate`). Until then it waits, however long: a closed page or another device goes on from there.

The server refuses every other way across the border: an ordinary move (`rp_move`), a founding while a ticket waits (`rp_ticket`),
a grown nation on a ticket (`rp_fresh`), and a founding in the region without the promise (`rp_promise`), within 14 days of
leaving it (`rp_wait`) or by a player it is closed to (`rp_banned`). Somebody who lives there may start over there.

- **Going in** needs the promise, 14 days since last leaving (`RP_WAIT`), no region ban, and no war, casus belli or divisions
  away, like any move. A full region lets a move in.
- **Going back** is never refused and goes to the original region; to another only while that one is closed.
- **New players** found their first nation there from the front page or the charter, once the region is open (the owner, 2 January
  2027). The page says what the region is and asks for the promise (`rpmJoin`); the nation says it was given (`n.rp.k` `new`).
  Nobody is put there without choosing it. A full region takes no founding. Such a nation has no original region: it may move to
  any open one, and a moderator moves it to Meridian Reach. `rpMember.f` is its founding; with no `at`, the mentors welcome it
  as any newcomer (docs/newcomers.md).
- **Gifts:** some gift marks pay land credits for as long as they stand. What they would pay a second time is taken off as
  `n.mvl`.
- **Restoring** the old nation from Recently dissolved uses up the ticket (`rpRestored`).

Records, server only, deleted with the account: `rpMember/{uid}` `{in, home, at, f, left, n, w, ws, ban}` and `rpTicket/{uid}`.

Only an admin opens the region, in Region control: the Frontier Orchestrator (`functions/efo.js`) leaves it out, so it never
opens the region by itself and never sends newcomers there, and it cannot be the region new visitors start in.

## The staff

Portal, World › Roleplay region. **In the region** is for admins and moderators: who lives there, their warnings, and Warn,
Move out and Ban, each with a reason the player reads; below it, who is banned, and Lift the ban. **Sign-ups** is an admin's
alone. A warning opens a window in the game until the player has read it. A ban here closes this region only; a ban from the
game stays an admin's. Nobody acts on themself, and a moderator not on an admin. Everything is in the audit log (`rp_warn`,
`rp_out`, `rp_ban`, `rp_unban`).

## Signing up (until 1 February 2027)

- **The bar** tops every tab of the player's own Nation page, the World page and the Great Map, until 1 February 2027 00:00 UTC (`RPS_OPEN`; the server's
  `RP_OPEN` refuses later sign-ups). Not in the observer's and "View as player" tabs, and not for a fallen nation. Once the
  region is open, those who signed up see a bar with the move instead, for four weeks or until they press Not now.
- **The window** lists the rules and takes the sign-up, with the promise to tick first. A signed-up player sees since when,
  and can take it back. The words of the promise are version `RP_PROMISE`: raise it when they change.
- **The record** is `rpSignup/{uid} {t, v, nm, reg}`, read and written by the server only, deleted with the account. The
  browser keeps its own player's answer (`edictum.rps`) and asks again after twelve hours (`RPS_TTL`).
- **The portal's Sign-ups tab**: how many, in the last day and week, by day, by region, and who. The count is of everyone; the
  rest is of the newest 3,000 (`RP_LIST`).

Tests: `test/roleplay.test.mjs` and `test/roleplay-move.test.mjs` (quick); `test/roleplay-e2e.mjs` (`npm run test:roleplay`) and
`test/roleplay-move-e2e.mjs` (`npm run test:roleplay-move`), which plays a move in, a warning, a move out and a ban.

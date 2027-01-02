# Newcomers: a mentor's welcome (2 January 2027)

A nation in its first three days gets a letter from a person, not from the game: a mentor, an ambassador or a member of
staff writes it in their own words, sends a gift box with it, and is that nation's mentor for its first two weeks. The
owner asked for it on 2 January 2027 and chose the plan with ideas 1 to 5. It takes the place of the ambassadors' "Newly
founded" list.

| Part | Where |
|---|---|
| The rules and the ops | `functions/newcomers.js`, on the `civic` callable (`nw…`) |
| The new nation's side, fair play, the call for mentors, what the desk asks | `game/parts/js/2027-01-13-newcomers.js` (after start-up) |
| `n.nwb` and the card pattern, which every page needs at once | `game/parts/js/2027-01-13-newcomers-core.js` |
| The desk's Newcomers tab and the figures | `game/lazy/mentor.js` (`mtrNewHTML`, `mtrNewFigHTML`) |
| The tests | `test/newcomers.test.mjs`, `test/mentor-lazy.test.mjs`, `test/newcomers-e2e.mjs`, `test/rules.test.mjs` |

## For a mentor

- **The list** (Mentor Desk › Newcomers; the portal's Ambassador's desk › Newcomers) has every nation founded in the last
  three days: its region, when it was founded and last online, and who has welcomed it. The mentor's own region comes first.
  It never shows how anyone signs in, an email or an address. A nation founded again by a move into or out of the
  roleplay region (`rpMember/{uid}.at`, docs/roleplay-region.md) is not on it, rings no bell, gets no welcome and is in no
  figure: its player is no newcomer. It keeps `n.nwb`, so a box opened before the move is not given twice.
- **Who may take one.** The region's own mentors at once. Anyone else once the nation is five minutes old, or at once while
  nobody from that region is on duty.
- **Write a welcome** keeps the nation for that mentor for 15 minutes. With no letter sent by then it is free again.
  Somebody still writing near the end keeps it for another 15.
- **The letter** is the mentor's saved welcome, with the nation's name filled in where it says `{name}`, and one line for
  this nation only, which the page asks for every time. Beside it stands what the nation has done so far: its flag,
  capital, motto and latest edicts (not when its laws are classified). There are no automatic letters in a mentor's name.
- **The bell** rings for the mentors on duty when a nation is founded: those of its region, or all of them when it has none.
- **My newcomers** lists those welcomed in the last 30 days: who wrote back, who came back another day, who has gone quiet.

## The gift box

Each box opens in two halves: the first at once, the second 20 hours after the letter, together with the **Lanterns** card
pattern (`p-lantern`), which only a mentor's box gives.

| Box | In all |
|---|---|
| The Builder's box | 30 timber and 30 iron |
| The Merchant's box | 30 goods and 30 oil |
| The Statesman's box | 2 land credits |

- Never without a letter: both are written in one transaction.
- One box for an account, ever, also when it dissolves its nation and founds another. A box not opened in full stays the
  nation's when another mentor takes over.
- At most 20 boxes a mentor a day (UTC), and none to a nation that plays from the mentor's own connection. The letter can
  still go without one.
- The server marks a half opened (`o1`, `o2`) and says whether to pay it; the nation's own game adds it to its stock. It is
  paid again only within a day, and only while the saved nation does not say it was paid (`n.nwb`, one bit a half).

## For the new nation

- The letter opens on its screen, with the box and a field to write back, so nobody has to find Messages first. It is an
  ordinary letter as well, so push and email work as for any other.
- For two weeks a bar on the Nation page names its mentor: write to them, open the box, ask for another mentor, or report.
- **Another mentor** puts the nation back on the desk's list, for anyone but the mentor it had. **A report** makes a support ticket with the letter in it.
- **When its mentor stops** (a mentor removed or away too long, an ambassador or a moderator who loses the role) the nation
  goes back on the list too, marked `left`, unless that player still has another role on the desk (`mtLeftDesk`). The bar
  says so, and the box can still be opened.

## Fair play

For a week after the welcome its mentor sends the nation no trade or land offers and no invitation to an alliance. The
server refuses land offers and invitations (`nwFair`). Trade offers are written by a game itself, so the mentor's game
refuses to send one and the new nation's game does not show one.

## The call for mentors

A player with a linked account and a nation of at least three days old sees a card on the Nation page when their region
has no mentor or ambassador and at least `NWM_CALL` (20) nations were founded there in three days. It leads to the
application. "Not now" hides it for two weeks. It is not shown to somebody whose application waits or was declined in the
last 30 days.

## The figures

Under Your figures, over 30 days: how many were welcomed, how many within ten minutes of being founded, how many wrote
back, and how many still play after a week (saved at least a week after their founding; only nations founded a week ago or
longer). Counted once an hour. Nations that are gone are in none of them, so the shares read a little high.

It also compares nations founded while a mentor was on duty with those founded while nobody was. That is the fairer test
of whether a welcome helps, because a mentor may choose nations that were likely to stay anyway. The number on duty is
kept at each founding (`rcHello/{uid}.du`), from this release on. Fewer than 20 nations in a group is called too few.

## The record

`ambGreet/{uid}`, one a nation, written by the server only; the nation and the mentor who wrote read it (firestore.rules).
The fields are described at the top of `functions/newcomers.js`. Records from before 2 January 2027 (`{by, nm, t, reg,
wrote}`) still count as a welcome. It goes with the account; a mentor who closes their account leaves no name or letter on
the records of others (`mtFreeNewcomers`).

# Neighbours: welcome baskets, newcomers' questions, civic honours

Added 29 November 2026 (ideas 2, 4 and 6 of the culture and collaboration list). Three ways for a region to look
after the players who join it, and to honour the nations that do. All three live in the game section
`neighbours (29 November 2026)` at the end of `game/edictum.html`; the questions also have a server part in
`functions/regionchat.js`.

## Welcome baskets

| Rule | Value |
|---|---|
| Who receives | a player nation in its first 7 days (`WLB_DAYS`) |
| Who gives | a player nation of the same region, at least 3 days old (`WLB_GIVER`) |
| A parcel | 20 (`WLB_AMT`) of timber, iron, goods or oil, from the giver's own stock, with one of 5 set notes |
| A basket | parcels from the first 5 givers (`WLB_MAX`), one each |
| A giver | 3 baskets a day (`WLB_DAY`) |

Given from the newcomer's welcome line in the region chat (**Add to the welcome basket**) or from the Region page's
Newcomers card (**Add to the basket**). The giver's record keeps what it gave (`n.wlg`, in the shared half, as
diplomatic gifts are); the newcomer's game reads its neighbours' records, takes each parcel in once (`n.wlr`), tells
the player, notes it for the bell and shows a **Welcome basket** card on the Region page with **Thank them in the chat**.

Nothing is created: every parcel leaves a neighbour's stock, so a basket cannot be used to make stock with second
accounts, and the parcels need no trade lock. A parcel whose newcomer is still playing 5 days later (`WLB_STAY`) is
marked `s` and counts once more for the giver's civic honours.

## Newcomers' questions (Ask the region)

A nation in its first 7 days sees **Ask the region** above the region chat's writing box. A line sent with it is a
question (`rcPost` with `q: true`):

- the server checks the nation's age (`RC_ASK_AGE`, from the account's founding) and allows 3 a day (`RC_ASK_DAY`,
  kept in `rcPace/{uid}.q`); a question is words only, in the region's own chat, never an answer itself;
- it is drawn marked, with an **Answer** button; an answer by anyone but the asker counts on it (`qn`, and `qb`, the
  first to answer), and the answerer's game counts it for civic honours (tally `qans`);
- unanswered after 15 minutes (`RC_ASK_WAIT`), it goes up to the World chat (`rcAskUp`): a copy under the asker's
  name, marked `q` with `qr {reg, id}` (an answer there counts on both lines), and a pointer line for the Ambassadors in
  their chat. The asker's game asks for it, the region's other games a few minutes later in case the asker has left;
  the first does it, the rest are told it is done. Not for a question answered, older than a day, or whose asker is
  silenced.

## Civic honours

Points for helping others, counted by the nation's own game from its tallies (the wonders from its gifts), each source
capped:

| Source | Points each | Counted up to |
|---|---|---|
| Welcome baskets filled | 5 | 40 |
| Newcomers you welcomed who stayed | 5 | 40 |
| Newcomers' questions answered | 4 | 50 |
| Newcomers greeted in the chat | 2 | 50 |
| Diplomatic gifts sent | 1 | 60 |
| Gifts answered with thanks | 1 | 60 |
| Wonder phases you helped finish | 3 | 60 |
| Great Dam phases you helped finish | 2 | 20 |
| Peace made | 3 | 20 |
| Trade deals signed | 1 | 40 |
| Nations admitted to your alliance | 2 | 25 |
| Players recruited | 8 | 25 |
| Commended by the Assembly | 10 | 10 |
| Dig finds given and digs shared | 2 | 25 |

Wonder phases are the finished phases of the Great Statue, the Great Lighthouse, the Hall of Edicts and the voted wonders
that the nation gave its share to (`chWonders`, the same record its land credits are read from), also in a region it left.
The Great Dam's own line counts its finished phases the nation gave to (`chDam`). The commendations are the tally
`asm:lau`: the Assembly's outcomes are written by a save hook, after `tallyScan`, and counted by `tallyLate`.

Ranks: Resident 0, Citizen 10, Good Neighbour 40, Trusted Neighbour 100, Benefactor 220, Patron of the Region 400,
Pillar of the Region 700. Titles at Good Neighbour, Benefactor and Pillar of the Region. The total is kept in the
shared half (`n.chp`, never lower than before), so other players see the rank: a wreath beside the name in the chat
from Good Neighbour up, a line on the nation's pages, and the Civic table on the Achievements page. Civic honours make
no nation stronger.

## Tests

- `test/neighbours.test.mjs` (in `test:fx`): basket rules, the gift paid and taken in once, the record's fields,
  civic points, ranks and titles.
- `test/civic.test.mjs`, "Region chat questions…": the server's question rules and `rcAskUp`.
- `test/neighbours-e2e.mjs` (`npm run test:neighbours`, CI suite `neighbours`): the whole flow in the browser.

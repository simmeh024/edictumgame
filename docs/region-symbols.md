# Regional symbols

Added 24 December 2026. Each region can choose symbols of its own: **a thing** (an animal, a plant or an object, 64 of
them) and **two or three colours** (of 24). The game draws the region's **seal** and its **flag** from them. The members
suggest, the Delegate makes the ballot, the region chooses, and lines in the region's chat lead its members to the vote.

## From a suggestion to a flag

1. **Suggestions** (Assembly › Proposals › Symbols for the region). Any member with a seat sends one in; a new one takes
   the place of its last. The Delegate may have four in at once, so a small region can fill a ballot too. The Delegate
   can ask the region for them, once every three days: a line in the chat.
2. **The ballot.** The Delegate, or its Vice-Delegate while it is away, puts two to four suggestions on it, with a
   sentence of its own if it likes (100 characters, through the chat's filter; a moderator can take it off from the
   chat's card), and opens the vote. That cannot be called back. A card goes out in the chat.
3. **The vote** (Assembly › The vote, over the resolution). Three days, one vote for each member with a seat, changed as
   often as it likes until the close. There is always one choice more: *None of these*, or, in a region that has symbols,
   keeping them. Computer nations do not vote. Every member sees the counts; nobody sees who voted for what.
4. **The last call.** In the last twelve hours a member who has not voted sees a line in the chat, with a button to put it
   away. The page draws it; no server sends it.
5. **The count.** Votes of members who still have a seat at the close. The most votes win. On a tie the Delegate decides:
   the one of the tied it voted for itself, else the one it put higher on the ballot, and *None of these* last. The
   result is a card in the chat.

| After the vote | The next vote |
|---|---|
| a winner | 60 days later at the earliest |
| the region kept the symbols it had | 60 days later |
| none of the suggestions, or nobody voted | 7 days later |

No two regions have the same thing, nor the same colours in whatever order. A suggestion another region takes while the
vote runs cannot win; the next one does. The thing must read on its field (a contrast of 3 at least) and the trim must
show on it (1.25).

## Where they show

The seal, the flag and the names on the **Region page** and in the Assembly's **Rulebook**; the flag over the Assembly's
**chamber** and at the head of the **region's chat**, where the banner hangs that a resolution can borrow from a member
(`fl`). Of the two, the one decided last flies; the seal stays either way.

## The code

| What | Where |
|---|---|
| the things, the colours, the rules, the count | `functions/region-symbols-core.js` |
| the operations (`symState`, `symSuggest`, `symDrop`, `symCall`, `symOpen`, `symVote`, `symHush`, all through `civic`), the close, the chat's lines | `functions/region-symbols.js` |
| the clock: votes whose time is up, one query a minute | `functions/haalesh-exile-clock.js` (a page that asks after the close counts it too, which is how the Forbidden Reach's votes close) |
| the drawings and every part of the page | `game/lazy/regsym.js`, a lazy page |
| where the page asks for it | `game/parts/js/2026-12-24-region-symbols.js` |
| who has a seat, who is Delegate | `regionSeats` in `functions/civic.js`, from the region view the Assembly's page uses |

Stored: `regionSymbols/<region>` (the server's alone: the suggestions, the ballot, who voted for what, `end` for the
clock), `regionSymbols/_all` (what each region has), `regionIdentity/<region>` (public: `sy` the symbols, `sv` the vote open
now) and the chat's lines `sym-<id>-c`, `-o` and `-r` (`sys: 'sym'`, `sy.kd` which of the three; `x` holds the words, which a
page from before shows).

**A new thing:** its name in `SYM_THINGS` and its drawing in `THINGS`, in the same place in both. The drawing's shapes are
explained above it; look at it at 34 pixels, in a set of two colours and in one of three. Never take a thing or a colour
away, or change its key: a region may have it.

## Tests

- `test/region-symbols.test.mjs` (`npm run test:fx`): the rules, the count, that page and server agree, every drawing and card
- `npm run test:symbols`: the server on the emulators
- `npm run test:region-symbols-e2e`: from the first suggestion to the flag, in the browser (`SYM_SHOTS=<folder>` keeps pictures)

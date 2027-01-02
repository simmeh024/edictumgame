# The war channel (Citadel Ares, R1 1e)

From [#847](https://github.com/simmeh024/edictumgame/issues/847) (ideas 401, 402, 404, 412, 414 and 446 in the private design
document). When a casus belli is sent, or a war begins without one, a channel opens between the two nations: "Zatra ⇄ Lucanto".
It holds the deals between them and the game's own lines: battles, hexes taken, sieges laid. **Nobody writes in it.** Dark until
Citadel Ares 1 goes live: it works in the Forbidden Reach alone while `ca1` is off (`functions/ca-gate.js`).

- `functions/ca-chan-core.js`: the kinds of line, who hears each, and what a copy of a channel holds. Pure.
- `functions/ca-chan.js`: the writer. Whatever happens in a war calls it, in the same transaction.
- `game/parts/js/2026-12-31-ca-channel.js`: follows the channels, counts what is new, puts the tabs into the chat drawer.
- `game/lazy/cachan.js`: draws a channel, and the War Room's part.

A deal is answered on its card: [ca-cards.md](ca-cards.md) (#848), with the limits on cards and the defender's mute.

Not here yet: free words between the two (#889), a computer nation's own lines (#854), the War Room page (#861).

## Each nation its own copy

A channel is not one shared document. Every nation that reads it has a copy among its own forces ([ca-forces.md](ca-forces.md)),
which nobody else can read and nobody but the server can write:

| Path | What it holds |
|---|---|
| `caForces/{uid}/chn/{casus belli}` | the channel: the two nations, this one's side, when the first attack can come, how it stands, who joined, how it ended |
| `caForces/{uid}/chl/{id}` | a line: its channel, its kind, when it happened, and the fields its kind lists |

So what one side does not know is in none of its documents. `CHAN_LINES` lists every kind with its fields; `chanLine` copies those
and nothing else, each held to what it may be. There is no field for a player's words.

| Line | Who hears it | What it tells |
|---|---|---|
| `open` | the two | who sent the casus belli, or began the war without one, or to stand by which ally (#850) |
| `no` | the two | the demands refused |
| `offer`, `ofr`, `broke` | the two | a counter-offer; one refused; settled land that was not handed over, so the casus belli stands again |
| `war` | all | the war begins |
| `battle` | each of the two its own | won or lost, attacked or held, where, and its own report ([ca-battle-report.md](ca-battle-report.md)) |
| `hex` | all | who took which hex: the map shows that to the whole region |
| `siege`, `lift` | the two | a base besieged, and how that ended |
| `seen` | the nation attacked | troops on their way, as its warning tells it ([ca-warnings.md](ca-warnings.md)) |
| `cfo`, `cfr` | the two | a ceasefire offered, refused |
| `pco`, `pcr` | the two | peace offered, with how many hexes it hands over and asks for; refused |
| `cf`, `cfe` | all | a ceasefire began; one ended early |
| `join`, `left` | all | a nation joins the war on a side, or leaves it |
| `end` | all | how it ended |

- *All* is the two and every nation that has joined and not left: what the whole region may see anyway.
- **A march is a line only for the nation it is coming to, and only once that nation has seen it.** The attacker is not told that it
  was seen. Its own marches are on its map, not in the channel.
- A computer nation has no copy: it reads nothing.
- An offer of a ceasefire or of peace that is taken back is not told; its card goes.

## From its opening to its end

1. **It opens** with a casus belli ([ca-casus.md](ca-casus.md)), or with the declaration of an attack without one
   ([ca-undeclared.md](ca-undeclared.md)). Its id is the casus belli's.
2. **The line under its name** is the time to the first possible attack. It follows the casus belli itself, so it moves when the
   other side's time to answer starts. Then: since when they are at war, or how long a ceasefire still holds.
3. **Others join.** A nation at war with the same enemy as a member of its defence pact joins that member's channel, on its side,
   when its own war begins (`chanJoins`). It hears what everyone may see, from then on: no earlier lines, no battles, no sieges, no
   offers. When its own war with that enemy ends it leaves, and keeps its copy, read only.
4. **It ends** with the peace; or, when no war comes of it, when the demands are met or the casus belli runs out. Settled land that
   is not handed over opens it again.
5. **It is read only from then on**, and stays with the reports of the war's battles: 90 days (`CHAN_DAYS`), the same as they are
   kept. The drawer keeps its tab for a day; the War Room lists it among the earlier channels.

## Where it is

- **The chat drawer**: a category War, with a tab for each channel. What is new counts on the tab and on the Chat button: lines of
  the last day that have not been read on this device, not what the nation did itself.
- **The War Room** (#861, [ca-war-room.md](ca-war-room.md)): War channels, each with its last three lines, and the earlier ones.
- **The other nation's war box**: a button that opens it.
- A player who has turned the chat off in Settings reads it in the War Room itself.

A deal that still stands is a card in the place of its line: the demands, a counter-offer, an offer of a ceasefire or of peace. It
says what is offered and until when, and has the buttons that answer it ([ca-cards.md](ca-cards.md)). For who waits for an answer to
the demands or a counter-offer it leads to the War Room. In a channel its defender has muted (`mu` on its own copy) the cards
(`CHAN_CARDS`) still count as new, the other lines do not. A line about a battle opens the battle pop-up; a report the page does not
follow any more is read when it is asked for.

## What it costs

| | Reads | Writes |
|---|---|---|
| A channel opens | none more | 4: two copies, two lines |
| A battle | none more | 2 lines, and 2 more when land passes; one more for each nation that joined, for the land |
| A war begins | the other wars of the two, when one of them is in a defence pact | 4, and more for each channel joined |
| A war ends | the wars its two nations had joined | 4 |
| A page | the channels as they come; the last 60 lines while one is open; up to 200 when one is opened | none |

Lines and ended channels delete themselves (`exp`, a TTL policy in `firestore.indexes.json`). A line that cannot be written is
logged and left out: the war goes on without it.

## Tests

- `test/ca-channel.test.mjs` (in `test:fx`): every kind of line and who hears it; through the game's own code, a casus belli, a war
  without one, battles, sieges, a march seen, ceasefires, joining and leaving, and every way it ends; that neither side's documents
  ever hold what only the other knows; that a computer nation has none.
- `test/ca-channel-page.test.mjs` (in `test:fx`): nothing to type in, in the code and in what it draws; the words for each reader;
  the cards; the tabs and what is new; the War Room; nothing at all where `ca1` is off.
- `test/ca-channel-e2e.mjs` (`npm run test:ca-channel`), in a real game page in the Reach: opened by a casus belli and by an attack
  without one, a battle won by a march, a ceasefire, the cards answered, the peace; dark, and at phone width.
- `test/ca-forces-rules.test.mjs` (`npm run test:rules`): no other player reads a copy, and nobody writes one.

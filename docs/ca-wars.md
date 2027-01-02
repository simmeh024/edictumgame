# How a war ends

Operation Citadel Ares, part 1e (#844; idea 443 in the private design document). A war that began with a
[casus belli](ca-casus.md) has a goal, what its sender demands, and a score. The server ends it by itself: when the demands
are met, when the attacker stops winning, or when it has lasted long enough. Then a truce keeps the two apart. Dark until
Citadel Ares 1 goes live: it works in the Forbidden Reach alone, and wars are kept only while the lever **Casus belli**
(`cb`) is open. So has a war begun [without a casus belli](ca-undeclared.md) (#843), with nothing demanded (below).

Code:

- `functions/ca-war-core.js`, the rules: the score, when a war ends and by which rule, what a battle changes, the peace laid
  over two records. No import, no reads and no writes.
- `functions/ca-war.js`, the saves: the save that begins a war (`warBegin`), one that offers peace or surrenders
  (`warSaves`, `warSavesNote`), and how long a truce holds (`truceUntil`).
- `functions/ca-war-due.js`, the end: the due event `war`'s handler (`WAR_DUE`), a battle noted on its war (`warBattle`,
  `warFight`), the question whether a war is on (`warRead`, `warDone`), and the word to both players (`warTell`).
- `game/parts/js/2026-12-24-ca-wars.js` follows the wars, lays the server's peace over the game's own (`pairWar`), writes it
  into the nation's record (`cwrTake`), and has the notices, the news and the Dispatch. `game/lazy/cawar.js` draws the score,
  the war box and the peace card, in the frame of `game/lazy/cacasus.js`.
- What happens in it is told to the two in their war channel ([ca-channel.md](ca-channel.md), #847), and to the nations that
  joined it: `jn` on a war is who did (`{uid: {nm, s, t, x?}}`), `ji` which other wars its own two joined with it. `al` and
  `aln` are on a war joined beside an ally, `wl` says who waits for its end to join or leave a defence pact ([ca-pacts.md](ca-pacts.md), #850).

## The two sides

The **attacker** is the nation that demands: the sender of the casus belli, whichever of the two struck first. The other is
the **defender**. The **demanded land** is the hexes of the casus belli and the hex of a city it demands. A demand for
anything else (tribute, an alliance left, reparations, an apology) can only be met by the defender's word.

## The six ways a war ends

The first of these:

| Key | Its name | When | Ledger `v` |
|---|---|---|---|
| `held` | Demands met | the attacker has held all the demanded land, without a break, for `war.hold` hours | 1 |
| `give` | Demands accepted | the defender accepts the demands (below) | 2 |
| `idle` | Peace with no gains | `war.idle` days have passed since the attacker last won a battle against the defender, or since the war began | 3 |
| `max` | Peace of exhaustion | `war.max` days have passed since the war began | 4 |
| `terms` | Peace by agreement | both offered peace, or an offer was left unanswered for its time, as nations always could | 5 |
| `surr` | Surrender | one of the two surrendered | 6 |

| Number | Default | What |
|---|---|---|
| `war.hold` | 24 hours | how long all the demanded land must be held |
| `war.idle` | 7 days | without a battle won by the attacker |
| `war.max` | 21 days | how long a war lasts at the most |
| `war.truce` | 30 days | the truce after any peace between two players' nations |

All spans are the region's own time, four times shorter in the Forbidden Reach. A war keeps the spans it began with (`T`), so
a change in the portal moves no war under way.

- **The land:** a peace moves no hex. Each side keeps what it holds at that moment, but for what the terms hand over. The
  divisions in the field go home from the other's land: [ca-ceasefires.md](ca-ceasefires.md) › A peace (#845).
- **A ceasefire** ([ca-ceasefires.md](ca-ceasefires.md), #845) stops the first, the third and the fourth clock for as long as it
  holds. `xl` is the war's last possible day with its ceasefires counted. So does a pause of the region's wars
  ([ca-pause.md](ca-pause.md), #846); the two together count once.
- **`held` ends the whole war.** Demands beside the land fall with it.
- **What the two agreed on goes first:** peace offered by both, or a surrender, before an end by the clock that no run has
  sealed yet (`warAgreed`).
- **It is over from its last moment,** not from when the server got round to it: `x` is that moment, and from then on no
  battle, siege or landing between the two is let through, sealed yet or not (`warPc`).
- **An offer of peace** left unanswered counts after the wait of the side that owes the answer, by how far it has faded
  (`peaceWaitMs`). It is made by a card, with terms about the land, and accepted by one: [ca-cards.md](ca-cards.md) (#848).
- **A nation gone,** fallen, founded again, Dormant ([ca-quit.md](ca-quit.md), #851) or moved to another region, or the lever closed: the
  war is `void`, with no peace and no truce. But for the lever, the divisions of the other nation go home.

## The score

From −100 to 100, seen from the attacker:

- All the demanded land is worth 60, in equal shares for its hexes.
- A battle won is worth 10 and a battle lost costs 10, together 40 at the most, either way.
- With no demanded land the battles count up to 100.

The score ends nothing. It says who is winning. What ends a war is the table above.

**A battle** is one of the referee's (today's attack: `functions/index.js` `battle`), or one a march fights at its arrival
(`functions/ca-march-due.js`). It is noted on the war in the transaction that fights it, so the score never waits. A demanded
hex counts for who last took it. A third nation that takes one (`caHex`) ends the attacker's hold.

## A war begun without a casus belli

A nation can begin a war at a price, without a word first ([ca-undeclared.md](ca-undeclared.md), #843). It is kept as any
other from the save that begins it (`nd: true`), with these differences:

- Nothing is demanded: its battles alone are its score, up to 100 either way, and `held` and `give` cannot end it.
- `war.idle` runs from the declaration, the 12 hours in which its attacker may not attack included.
- Those 12 hours go with that war. A war the other side begins later is another one, and holds nobody to them.

The truce after any war keeps one out like this as well (`ca_cas_truce`), also while neither record says peace yet. It is
longer than the 14 days its attacker has to wait after one, so after a peace it is the date the game names.

## Accepting the demands

The defender can accept what was demanded as long as the war is on (`caCasusAns`, `a: 'give'`), from the war box, the war
office and the pop-up of a war that began while it was away. It works as giving in before the war did
([ca-casus.md](ca-casus.md) › Giving in, and a counter-offer), with these differences:

- The war is over at once.
- Hexes the attacker has taken already are left out (`g.hd`): it keeps them.
- It earns the attacker no honour (*Won Without a Shot* is for a war that never was).
- There is no counter-offer in a war.
- Land that is not handed over in three days breaks the peace: the truce falls (`brk`), the casus belli stands again for its
  days, and its demands cannot be accepted a second time (`ba`).

## The truce

After any peace between two players' nations, neither may send the other a casus belli or begin a war with it for `war.truce`
days: any of the six ways, and also a peace of before this part. The server refuses both (`ca_cas_truce`, with `until`), and
the game takes a refused war back out of the record. Where the casus belli lever is closed, and with a computer nation
without a kept war, it is as it was: 72 hours, and 14 days after a surrender. A truce that began holds whatever the lever.

## In the records

The two nations' own records still say who is at war (`wars`, `peace`, `surr`), and only a nation's own game writes them. The
server's peace is laid over them wherever the server or a page asks (`peaceLay`, `pairWar`), so nobody waits for a nation
that is not playing. When a nation's game is next open it writes the peace down by itself: `n.peace[foe]` at the peace's
moment, a line `warend` in its history, and 2 happiness, as after any peace. A war declared after that moment is a new war.

## The document

`caWars/{a~b}`, one for each two nations, their latest war; read by everyone of the region's database and written by the
server alone. Its fields are described at the top of `functions/ca-war-core.js`. `live` is true while the war is on and until
both records say peace too: the whole region follows those (200 at the most). `open` is true until the truce is over: a
nation follows its own. All queries are equalities, so there is no composite index. A nation that is deleted takes its own
with it.

One due event of kind `war` ([ca-resolver.md](ca-resolver.md)) looks at it at `x`, sooner when peace is offered or the land
is held, a day after the peace, and when the truce ends. A page whose own war has run its course asks the server to look
(`referee.caResolve`), at most every 30 seconds.

The peace is sealed in both armies' ledgers as the record `war` ([ca-ledger.md](ca-ledger.md)). Both players get a push
message or a letter when the server ended it, and the attacker when its demands are accepted.

## What a player sees

- **The war box**, on the other nation's page, on the map and in the War Room: the score as a bar from the middle (left is
  you), who holds the demanded land, the battles won, when the war ends and by which rule, and the button to accept.
- **The sealed peace**, a card shown once on each device: how it ended, the battles, the demanded land and the truce. Not for
  a peace the player accepted itself.
- **The box under a truce:** how the war ended, and until when the truce holds.
- The bell, the region's news and the Dispatch, for the four ends the server knows first (`held`, `give`, `idle`, `max`).

## Tests

- `test/ca-wars.test.mjs` (in `test:fx`): the rules; each way a war ends; battles, the truce, a void war; the saves; dark.
- `test/ca-wars-page.test.mjs` (in `test:fx`): the page on stand-ins, both sides.
- `test/ca-casus-store.test.mjs` (in `test:admin`), on the emulators: a war's course, and its demands accepted.
  `test/ca-undeclared-store.test.mjs`: a war begun without a casus belli, from its save to its peace.
- `test/ca-wars-e2e.mjs` (`npm run test:ca-wars`), in a browser in the Reach. `test/ca-undeclared-e2e.mjs`: the score and
  the sealed peace of a war begun without a casus belli.

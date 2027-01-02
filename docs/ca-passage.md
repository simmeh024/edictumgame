# Citadel Ares: asking for passage in secret

Issue #927, part ca1: ideas 687 to 691. A nation can ask another that is no friend of it to let its armies over some hexes of its land, for
some hours. It may offer something for it, or promise something. The other lets it, or does not. It is between the two: nothing public says
so, and nothing tells anyone else. The land of a friend needs no asking ([ca-marches.md](ca-marches.md) › Passage, #925).

| What | Where |
|---|---|
| the rules, with no import, clock or Firebase | `functions/ca-ask-core.js`; the game's copy is `game/lazy/caaskcore.js` (`node tools/ca-ask-lazy.mjs`) |
| the op, and the words sent to the other side | `functions/ca-ask.js` (`caAskOp`) |
| how it is kept, its due event, a war and a dissolved nation | `functions/ca-ask-due.js` (`askPut`, `ASK_DUE`, `askLive`, `askForget`) |
| a march over that land, and off it at the end | `passOpen` in `functions/ca-pass.js`; `marchClear` in `functions/ca-march-core.js`; `passClear` in `functions/ca-march-due.js` |
| on the page | `game/parts/js/2027-01-15-ca-ask.js`, and the room in `game/lazy/caask.js` |
| asking from the map, and the way over that land | the march planner, `game/lazy/casend.js` ([ca-odds.md](ca-odds.md)) |

Passing without asking, being condemned for it, a spy finding out, and what it does to a reputation are later parts.

## The numbers

They are in `ASK_RULES`. Hours and days are the region's own, so in the Forbidden Reach they go four times as fast.

| Number | Value | What |
|---|---|---|
| `hours` | 72 | The longest passage, in whole hours from 1, counted from the moment the host agrees |
| `wait` | 24 hours | How long a request waits for its answer |
| `notice` | 6 hours | The notice of a host that calls a passage off |
| `day` | 3 | Requests a nation sends in a day, to all nations together |
| `again` | 7 days | After a refusal, before it can ask the same nation again. The one that refused can ask at once |
| `hexes` | 200 | Hexes in one request |
| `late` | 7 days | How long a request that is over can still be told to allies |
| `max`, `gold` | 5,000 and 50 | The most of each material, and of gold bars, in one offer |
| `duty` | 10% | Stamp duty on the materials, as in a land deal. None on gold bars |

## The acts

`civic({op: 'caAsk', a, d, …})`, where `d` is the other nation. A `ca1` op of the lever group `cb`.

| `a` | Who | What |
|---|---|---|
| `ask` | the guest | `hx` the hexes, `n` the hours, `r` the offer with `pay` (its payment), `vow` a promise, `tg` the nation it goes against |
| `back` | the guest | takes the request back while it waits |
| `yes`, `no` | the host | lets them through, or refuses |
| `tell` | the host | tells the allies in `to` |
| `end` | the host | calls the passage off: it ends after the notice, or at its own time when that is sooner |

- **Whom a nation can ask:** any other nation of its region, but none it shares an alliance with and none it is at war with. It needs a
  division. There is one request or passage at a time between two nations, whichever of them asked.
- **Against whom** is the guest's to say or not. Who says it must be at war with that nation.
- **The offer** is food, timber, iron, goods and gold bars. It is set aside in the guest's saved record first, as the price of a base is
  (`cabPaid`), and that payment pays for nothing else. Oil is not in it: a payment that is set aside cannot hold oil.
- **A promise** is one of a fixed list (`ASK_VOWS`), so that nobody can write freely to a stranger. The game does not hold anyone to it.
- **A computer nation** lets every army through at once. There is none to ask outside the Forbidden Reach.
- In a pause of the region's wars no act is taken ([ca-pause.md](ca-pause.md)).

## Who knows what

| Document | Who reads it | What is in it |
|---|---|---|
| `caAsks/{pair}` | nobody: the server alone, with no exception for an admin | everything about the two; the pair is both ids in order with a `~` |
| `caForces/{uid}/ask/{other}` | that nation | its own copy (`askView`). Only the host's says whom the host told |
| `caForces/{uid}/ask/_` | that nation | `sn`: when it asked in the last day |
| `caForces/{ally}/ask/t-{request}` | the ally that was told | who asked whom, for which hexes and hours, and against whom if the request says so (`askTip`) |

- The host can tell any player's nation it shares an alliance with, whatever it answers. The ally does not learn the answer or the offer.
  The guest is not told that anyone knows.
- The other side gets a push message and, if it takes war letters, a letter. So does an ally that is told.
- Nothing of it is in the Dispatch, a war channel, the public summary or the base map.
- The copies go 90 days after the last of it (`exp`, a TTL on both collections).

## On that land

While it lasts, the hexes are open to the guest's armies as a friend's land is: the letter `f`, at the speed of the host's roads. An army
never fights, takes a hex, ends or stops there.

- **At departure** the server asks for each stretch of such land whether the passage covers **every** hex of it, and whether the division is off
  it before the end. If not, the march is refused (`ca_mar_friend`, or `ca_mar_over` with until when). The stretch keeps the request's id
  (`fr[].gr`).
- **The planner** works with the same two rules. Hexes that were let are open, hex by hex. Where a division would leave them too late, the way is
  looked for again with that land closed.
- **The host** reads whose army is there and until when, as with a friend's ("as you let them").

## How it ends

The due event `ask` falls when the time to answer is up, or the time of the passage.

| How | `st`, `w` | The offer |
|---|---|---|
| Taken back | `off` | back to the guest |
| Refused | `no` | back to the guest |
| Not answered | `late`. There is no wait before asking again | back to the guest |
| Its time was up | `end`, `time` | to the host, less the duty |
| The host called it off | `end`, `rv` | back to the guest |
| A war between the two | `end`, `war`, at once | to the host when the guest began the war, otherwise back to the guest |
| One of the two is dissolved, or moves into or out of the roleplay region | `end`, `gone` | back to the guest |

What comes in or back is in the copy (`py`), and that nation's game puts it in the stock once, with what refits give back (`CRF_BACKS`).

A nation that moves to another region keeps its copies. What it asked or let in the old region runs out there, and what comes back from it
reaches the stock in the new one. Between two nations that both moved, the old one has to be over before a new request.

**The divisions** whose march goes by that passage:

- **not there yet**, with that land still ahead: it turns round and comes home;
- **on that land:** it goes to the nearest hex it may stand on, by the time it takes, on along its way or back (on when both take as long). It
  fights nobody, and the land it goes back over stays open to it. An attack becomes a move;
- **past it, or on its way home:** it goes on.

Its readiness and its place in the conquest cap come back. On the march: `cb: 'pass'`, and `sb` is the hex of its way it goes back to.
If the two share an alliance by then, nothing moves: the land is open to it as a friend's.

## On the page

- **The march planner.** Where the way crosses the land of a nation that can be asked, it has "Ask Peerland for passage…". The
  hexes are those the straight way crosses. Once it was asked or let, the same place says how it stands.
- **The private room** ("Passage: you and Peerland") is one window for the request, the answer, telling allies, calling it off and what came of
  it. It also opens from the other nation's war box, the War Room, the first page and the notices.
- **The War Room** lists every request and passage, and under "Told in confidence" what allies told this nation.
- **The World map** outlines the hexes: with a dashed line while a request waits, with a full one while they are open.

The Forbidden Reach's scenario "Ask me for passage" has a computer nation ask the tester, so that one tester can play the host
([forbidden-reach.md](forbidden-reach.md)).

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A request | the pair's document, the guest's limits, both nations' records and seats, their war, the army record, and with an offer the bases | 4 (the pair's, two copies, the limits), 1 more with an offer, and 1 or 2 for the due event |
| An answer | the pair's document; for a yes also both records, both seats and the war | 3, and 1 or 2 for the due event |
| Telling allies | the pair's document, and the seats and record of each ally | 3, and 1 for each ally |
| The end | the pair's document; of a passage also both seats, the army record, its marches on their way and the host's line | 3, and 2 to 4 for each march that turns |
| A march over that land | the pair's document for each such host, beside what any march reads | 0 more |
| A war that begins | the pair's document | 1 due event when there is anything between the two |
| The page | 1 listener (`ca.asks`) where `ca1` is on, none elsewhere | 0 |

## Tests

- `test/ca-ask.test.mjs` (`test:fx`): the rules, every refusal, the offer, the allies, granted, refused and called off, the march over that
  land and off it, a war, an alliance, a pause and a dissolved nation.
- `test/ca-ask-page.test.mjs` (`test:fx`): the page and the room. The planner's half is in `test/ca-send.test.mjs`, the way drawn on the map in
  `test/ca-march-map.test.mjs`, the division's card in `test/ca-hold.test.mjs`.
- `test/ca-forces-rules.test.mjs` (`test:rules`): who can read which document.
- `test/ca-ask-e2e.mjs` (`npm run test:ca-ask`): two players ask, answer, march through and see the passage end.
- `test/ca-dark-e2e.mjs`: a real region follows and draws nothing of it while `ca1` is off.

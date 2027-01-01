# The World Gateway: links with nations of other regions

30 December 2026. After the air routes (docs/air-routes.md) the owner asked for ideas for a tier IV of the Airport that
connects regions, and answered twenty of them with "Do all". This is how they were built. The map that goes with it is in
docs/great-map.md.

Code:

- `functions/gateway-rules.js` (the server's rules) and `functions/gateway.js` (the civic ops `gw*`);
- `game/parts/js/2027-01-02-world-gateway.js` (what the links bring, in the economy; loaded with the game),
  `2027-01-02-gateway-words.js` (what a player does with them; loaded after it), `game/lazy/gateway.js` (the page),
  `2027-01-04-gateway-edicts.js` (`GWY_ISSUES`) and `2027-01-04-gateway-achievements.js`;
- tier IV itself: `BTIER.airport[4]`, with the rest of the building's tiers;
- the Council's lane motion: `functions/council.js` and `game/parts/js/1070-giving-up-a-colony.js`; the Assembly's Regional
  Gateway: `game/parts/js/0210-assembly-round-three.js`.

Tests: `test/gateway-rules.test.mjs` (server and game agree; what a link brings), `test/gateway.test.mjs` (the server's steps),
`test/gateway-edicts.test.mjs`, `test/council.test.mjs` (the lane), `test/gateway-page.mjs` (the page in a browser) and
`test/gateway-e2e.mjs` (two players in two regions, on the emulators).

## What a player sees

**World Gateway**, tier IV of the Airport, one in a nation: a retool of a tier III Airport after its second upgrade, for 20 gold
bars. It has four gates for ordinary air routes and one of two lines: the **Trade Gateway** (three trades instead of two, and
their cargo burns half) and the **Grand Gateway** (its flights bring more, and Tourism).

On the page **World Gateway** (Abroad) a nation links up with nations of other open regions. Each link is asked for, paid, and
stands once the other side accepts:

| Link | Price | At most | What it brings |
|---|---|---|---|
| Flight | 120 goods, 60 oil | 3 | goods by the Tourism of the nation it flies to, twice what a passenger route pays, and Tourism +3; the nation it lands at has half the goods and Tourism +1 |
| Trade | 120 goods, 60 oil | 2 (3 with a Trade Gateway) | 25 to 500 a day of one resource for another; the two sides are worth about the same (food and timber 1, iron 1.5, oil and goods 2; at most 1.25 times) |
| Twin city | 200 food, 200 goods | 1 | +3 mood in both cities, Tourism +2 for both |
| Consulate | 150 goods | 5 | Tourism +1 for both; later flights, trades and a twin city with that nation cost half |
| World airline | 300 goods, 120 oil | 1 | 3 to 6 nations, no two from one region: 2 goods a day and Tourism +1 for every other member |
| Aid flight | 40 oil and its cargo | one a week | up to 500 units for a nation that asked for help after a crisis, in 2 hours; three flights at most for each call |

- The one that asks burns the oil: that of the way (the distance on the Great Map), and for a trade twice that of an ordinary cargo.
- Tourism from links is 15 at most, and goes again when a link ends.
- An offer stands for 5 days. Declined, taken back or run out, all of its price comes back, as far as the stores can hold it. Ending a link gives nothing back.
- A nation nobody has seen for 14 days, or without an Airport, or a closed lane: the link rests and brings nothing until that is over.

**Without a Gateway of one's own**, a nation with a tier II Airport flies as a guest: through a neighbour's World Gateway (the
host keeps 10% of what comes home, and may shut its Gateway to guests), or through its region's **Regional Gateway**. The Assembly
votes for that one; then every nation of the region can give to it until 6,000 food, 4,000 goods, 2,500 oil and 2,000 iron are
in. A guest has one link of each kind. Anyone can accept what is offered to them; a flight or a trade needs an Airport to land at.

**Between the regions.** Every link counts for both regions. Ten links between two make an **air bridge**: flights and trades between
them burn half the oil. The region at the top of the table on Monday 00:00 UTC holds the **World Fair** that week: flights there earn
double. The World Assembly Council can close the **lane** between two regions for 14 days, or open it again: nothing new starts between
them but aid flights, and their flights, trades and world airlines rest. Twin cities and consulates go on.

**To keep:** a stamp in the passport for each region reached, by a link or a long-haul flight (an award for stamps that go
all the way round the world); after two days a product of that region for the Museum; the arrivals hall with who
lands where, and a guest book that the nations at the other end can write a line in.

Thirty edicts (`gwy-*`) join the random draw of a nation with a stamp in its passport. `{FAR}` in a text is one of the regions
stamped, with its article ("the Silent Moors"), the same one all through an edict; it never begins a sentence. Eight
achievements stand under Aviation.

## How a link is kept

`regionLinks/{uid of the one who asked}_{id}`, written only by the server; every page reads those of its own region
(`r array-contains`), and `gatewayState/world` for the state of the world: links between pairs of regions, closed lanes, the
World Fair, last week's table, calls for help and the Regional Gateways that are open. The fields are written out at the top of
`functions/gateway-rules.js`.

1. The game pays, and writes the link into its own save (`gwq`): `{id, k, to, rg, p (the price), …}`.
2. Once that is saved, `gwOffer {id}` files it. The server reads the **saved record**, never what the page says, so a link that
   was not paid for cannot be filed. The checks: a way out, how many there are, the other nation still in that region, the region open, the lane open.
3. The other side answers with `gwAnswer {lid, yes}`.
4. The asker's game sees the answer. Accepted: the entry leaves the save. Declined or run out: the price goes back, once (the entry
   goes in the same commit), and `gwEnd` clears the document away.
5. Once a day each side tells how it stands (`gwSync`): Airport, Tourism, airline, flag, and how much of a trade it can send.
   What a trade moves is the smaller of the two, so nothing comes from nowhere.

What a link brings is worked out by the game (`wgFx`, `wgEcon`), for every nation of the region alike, as with any air route. The server's
numbers and the game's are held to each other by a test: change both.

What is in the save, in the half that the server and the region read (`gwl` is something else: gifts given): `gwq` (paid, not settled), `gwt` (aid flights unloaded), `gwno` (no guests), `gwtr` (Tourism that is there because of
links), `gwr` (the region the links are of), `psp` (stamps), `gwx` (products). `SAVE_BV` went to 5 with tier IV.

## What it will not do

- Nothing is given away: two sides of a trade are worth about the same, and an aid flight needs a crisis and a call.
- The hidden test region has no place in `WORLD_AT`, so nothing links to it, and it is in no list.
- No player can write a link, a line in someone's guest book or the state of the world; the guest book goes through the chat
  filter, and who is silenced in the region chat cannot write in it.
- Computer nations do not link up between regions.

## Adding more

- A new region needs a place on the Great Map (docs/great-map.md) and an export in `WG_EXP`.
- New edicts go in a list of their own, pushed after the last one (`GAT_ISSUES`, docs/gate-edicts.md): a nation remembers what it has seen by number.

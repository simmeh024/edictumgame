# Giving up a colony

Asked by the owner on 11 December 2026: "think of a way, more many ways to dispose of colonies, eg give the land back". Of 26 ideas the owner picked 1 to 9, 24 and 25, to be built in three parts:

1. **This part**: the colony's future form, give it back (1), let the land go (3), the slot and city recount (24) and what is built on the land (25).
2. Independence (4), giving land back to a lost tribe (2) and the independence edicts (5). These need new free-city requests on the server (`functions/free-cities.js`).
3. Selling, gifting, auctioning and swapping a whole colony (6 to 9), as a new kind of lot in land deals (`functions/land.js`). A city moving from one nation's record to another's is new there.

Until this part a colony could not be given up at all. The hex where it landed holds its land (`colonyLandings`), so that hex could not be released, swapped or dealt. A colony short of food or goods only shrank to that hex and stayed for good, paying its upkeep and filling a colony slot. A colony without a city also blocks every later landing party, because slots open one per colony with a city.

## Where it shows

- **The colony's future…** sits beside **Change its type** in all three places a colony shows: the Map's Landing parties tool, the panel of a colony's hex, and the colony cards on the Map's My nation tab.
- It opens a form in the Landing parties tool (`cleForm`), in the same way the change-type form opens. The form shows what giving the colony up does and has a red button to do it. When it can't be done, the form shows the reason and a Close button instead.

## What it does

Each hex of the colony is sorted (`cleSplit`) into one of four groups:

- **to**: land taken from a nation still in the region (a hostile landing's beachhead, a landing on an abandoned coast, a conquest). It is handed back to that nation (`n.bx`, the same way a peace that returns land does), and the player's goodwill towards that nation grows by 8 (`CLE_RULES.gw`, capped at `GW_MAX`).
- **free**: land the colony claimed. The claim is let go and the hex is free land again.
- **drop**: land taken from a nation that is no longer in the region. The conquest is dropped, so the hex falls free.
- **keep**: anything else (core land, land given in a deal). It stays the player's, as ordinary land.

A colony holding any land of another nation's is **given back** (`lndbk`). Any other colony is **let go** (`lndgo`), every hex of it, the landing hex too.

The rest happens either way, in one save (`cleDo`):

- **Land credits**: a claim made in the last 24 hours (`RELEASE_MS`) gives its credit back, as releasing does. An older claim, or one taken in a swap, does not: its credit is added to `n.mvl` (the credits a move costs), so the player's credits stay as they were. A claim paid for when claiming began (`n.lcgT`) costs no credit, so it counts as neither.
- **Cities** in the colony are abandoned by the same rules as any city (`c3AbandonInto`, split out of `c3Abandon` for this). Half of what work under way cost and all of what waits in the queue comes back.
- **Connections** (roads, railways, links, bridges, tunnels, canals) whose path touches the colony's land, or which end there, are taken up. An unfinished one gives back half of its base cost (`MP_TYPES` cost × steps). A finished one gives nothing back, the same as removing it by hand. A gold mine goes with its city.
- **Stores**: the colonists sail home with a quarter of what the landing cost (`CLE_RULES.back`). The cost comes from the voyage's record, which is kept for 30 days; after that, from what a landing that far costs today (`lndCost`).
- **The colony's record** (`n.cln`) goes. Its slot, the city it opened, its upkeep and its claim reach go with it (24). Cities founded meanwhile stay, as they do when a colony is lost.

## When it can't be done (`cleWhy`)

- The colony has joined the homeland or is lost already.
- The landing that took it is still ashore (its voyage is still at sea, within its day on the beaches).
- **Wartime**: a colony can only be given back, and only one without a city, because a city cannot be abandoned in wartime.
- A team the player sent out needed a claim that would be let go to reach its site (`xpHeld`), the same hold that stops a release.

## The record

- Log lines `lndbk` (a: the nation given the land, b: the colony's name) and `lndgo` (a: the colony's name, b: the number of hexes let go), with `fx` the land's name and `c` the landing hex. The city's own `cityab` line comes with them.
- History templates in `ST_LOG`. The bell kind is Colonies.
- The nation the land went back to gets a bell for 14 days (`cleBackTo`), read from the giver's log.
- How to play › Landing parties and colonies gets a paragraph about it.

## Tests

- `test/colony-end.test.mjs` (in `test:fx`): the sorting, the credits, the reasons, the plan, the record after it, the toast, the form, the clicks, the history and bell, and `c3AbandonInto`.
- `test/colony-end-e2e.mjs` (`npm run test:colony-end`, CI suite `colony-end`, group 1): a colony of claims with a city and a road, let go; a colony on an abandoned coast, given back. Both are checked on two players' maps.

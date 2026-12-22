# Infrastructure: reach and route buildings

The owner asked on 21 December 2026:

> Infrastructure: New transporation technologies and buffs to existing modes (e.g. increasing reach of
> bridges/shipping/tunnels, increasing production boosts, etc.). Add a building that boosts the range of bridges, a
> building that boost the range of sea tunnel and a building that boost the range of shipping lanes. give me ideas first

Of the 27 ideas, the owner picked 1 to 14, "only one building per nation". The owner did not set the numbers, unlocks
or costs. Those are marked **my call** below, so they are easy to find and tune.

- **Game**:
  - `game/parts/js/2026-12-21-infra-reach.js` holds the five buildings and every rule below. It is eager, because the
    buildings, the reach and the bonuses count from the first page.
  - The reach part (`0540`) has neutral hooks that the new part wraps: `mpReach`, `mpReachAdd`, `mpReachBase`,
    `mpCityBonus`, `mpComboOf`, `mpTrackK`, `mpHexK`, `MP_RX_MAX`, `mpRecX`, `MP_PW_FAST` and `MP_PW_CHEAP`. Code cut
    from that section on its own (the unit tests) works as before.
  - The canals part (`1140`) has a neutral `cnlIrrK` hook.
  - These read the nation's reach instead of the fixed constants: the Transport panel, the city page (bridges and sea
    tunnels), the crossing finder for cut-off land, and the route previews.
- **Server**:
  - `functions/venture-rules.js`: `JV_BORE`, `jvBores`, and `jvRoute(…, more)`.
  - `functions/ventures.js` (jvOffer): a joint sea tunnel may be 2 hexes longer when either nation's saved record has
    a finished Tunnelling Works.
  - `functions/build-rules.js` `BQ_B`: the five buildings' hours.
  - Routes themselves still have no server part.
- **Tests**: `test/infra-reach.test.mjs` (in `test:fx`).

## The buildings (ideas 1, 2, 3, 7, 14)

All five are one per nation (`one:1`) and in the Production group. Each works for the whole nation while one of its
cities holds it. If two cities somehow hold one, the best upgrade counts.

| Building | Unlocks (my call) | Cost (my call) | Hours (my call) | What it does |
|---|---|---|---|---|
| Highways Office | 20M | timber 20, goods 20, iron 10 | 5 | Route hexes outside a city's worked land yield 15% of their produce, instead of 10% |
| Bridgewrights' Hall | 25M | timber 35, iron 30, goods 15 | 6 | Bridges reach 4 hexes (base 3), 5 from its blue upgrade, 6 at gold |
| Hydrographic Office (coastal) | 35M | timber 25, goods 30, oil 10 | 6 | Shipping reaches 12 hexes (base 10), one more per upgrade, 17 at gold |
| Lock-keepers' Lodge | 50M | timber 30, food 40, iron 10, goods 15 | 6 | Canals run 20 hexes (base 15) and water 30% more food (base 25%) |
| Tunnelling Works | 75M | iron 80, goods 40, oil 30, timber 20 | 12 | Sea tunnels go under 7 hexes of water (base 6), 8 from green, 9 from purple, 10 at gold |

The Hall, the Office and the Works take the usual upgrades (grey to gold). Their upgrades extend reach instead of
adding output (`ugx`). The Highways Office and the Lodge do one flat thing.

## The reach (ideas 4, 5, 6)

- `mpReach(n,k)` is the base plus what the nation's building adds. It never goes past `MP_RX_MAX`: bridge 6, tunnel 10,
  sea 17, canal 20.
- A route planned past the base shape limit carries `rx`, the reach it was planned with. Every viewer's cleaner
  (`mpRouteShape`) keeps it, and the route keeps working if the building is lost later.
- The Transport panel says how far the chosen kind reaches and why ("Bridges reach 5 hexes: 3, and 2 more from the
  Bridgewrights' Hall in Portmore"). When nothing has been built, it names the building and its unlock. The map draws a
  dashed ring around the chosen origin.
- When a reach building is finished, or an upgrade adds reach, a Ministry of Works notice says so. It sits in the
  "Finished buildings" notification group, and its button opens the Map. The newest notice per kind also names the
  cut-off land (bridges, tunnels) or own cities (shipping) that it newly brings within reach.

## Route bonuses (ideas 9 to 12)

These apply to players only. Computer nations work as before.

- **Two kinds (10)**: a city on routes of two kinds or more gets its best bonus plus a quarter of its second best.
  For example, bridge 8% and road 4% give 9%.
- **Railway Station (11)**: a city with its own Railway Station gets +13% from a railway instead of +10%. Track on a
  railway whose two ends both have a Railway Station takes half the iron upkeep. The iron budget line says how many
  hexes run at half.
- **Harbour (12)**: a city with a Harbour gets +8% from a shipping connection instead of +6%. With a Grand Port
  (harbour tier 2 or more) it gets +10%.
- **Gold (9)**: at gold, the Hall raises every bridge's city bonus from 8% to 10%. The Works raises sea tunnels from 12%
  to 15%. The Office adds 3 points to shipping.
- The route previews and Ministry of Works notes give each city its own gain.

## The Public Works Act (13)

- It is a law (`policies.publicWorks`), granted by the edict "The Public Works Act". The edict needs a player with at
  least 15 million people and three finished routes, who does not already have the law.
- Under the law, every route goes up 25% faster (the route carries `pw:1`, which `mpBuildMs` honours). Bridges and sea
  tunnels cost 10% less.
- The edict is pushed after every other edict, so no edict's number moves.

## Joint sea tunnels (8)

- A joint sea tunnel may run `JV_RULES.bore` (2) hexes further, up to 12 hexes of water, when either nation has a
  finished Tunnelling Works.
- The game reads this from the saved records (`jvTunnelReach`). The server checks the proposer's record first and the
  partner's once it has read it.

## Known limits

- A game tab opened before this ships will drop routes that carry `rx` the next time it loads a record, until it
  reloads. The update banner asks within minutes.
- Other open PRs that push edicts at the end may need the pinned-position tests moved again when both land.

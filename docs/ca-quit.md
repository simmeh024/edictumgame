# Citadel Ares: an army nobody commands, and leaving the region

Issue #851, part 1e: ideas 456 and 457. A nation nobody plays fades in stages ([fading.md](fading.md)). Its army fades with it. And a
nation cannot slip out of a war by moving to another region.

| What | Where |
|---|---|
| the rules, with no import, clock or Firebase | `functions/ca-quit-core.js` |
| the stage of a nation, for the resolver's handlers | `functions/ca-quit.js` (`quitOf`, `quitLoad`, `quitGone`) |
| an army leaves, a nation is dissolved, a move is held back, the scenario | `functions/ca-quit-leave.js` (`leaveRun`, `quitForget`, `moveHeld`, `quitTry`) |
| on the page | `game/parts/js/2027-01-08-ca-quit.js`, and a base's morale in `game/lazy/caupkeep.js` |

## The stages

The clock is the fade ladder's: the time since the last save, without holidays, standing still while an admin holds it. Each stage keeps
what the one before it brought.

| Stage | From | The army |
|---|---|---|
| Quiet | 14 days | Units on order wait at the factory. Every base's morale falls to nothing, `morale.step` (5) a day |
| Neglected | 25 days | `quit.loss` (5%) of each base's units desert it a day |
| Unrest | 35 days | Only the Home Guard defends, in the field and in a base's last stand |
| Dormant | 50 days (30 for a nation played on fewer than 3 days) | The army leaves with the nation, and its wars are over |

A nation somebody plays again is active from its next save, and what is still there is its own.

- **Morale** ([ca-upkeep.md](ca-upkeep.md)) at 0 means divisions that fight at ×0.85, the lowest strength it can bring. When the player is
  back it goes by the life at the bases again, from the next day on.
- **Desertion** is worked out on the day of base morale. At least one unit leaves a base, never the last; the reserve goes first. Divisions
  away, battalions in refit and a base under siege lose nobody. It takes the place of the desertion for low morale, which is only for a
  nation somebody has just played. It is no loss in battle and counts towards no cap ([ca-caps.md](ca-caps.md)).
- **Orders** ([ca-orders.md](ca-orders.md)): the factory works on and keeps its times. A batch that is done waits there. The due event looks
  again every hour of the region's time (`QUIT_LOOK`), and the order says when (`wt`), so units come in within the hour once the player is
  back.
- **Defence:** the divisions stay where they are and are not in the battle, so they lose nobody either. `defendersOf` still counts them for a
  surprise: they are there.
- **Computer nations** never fade.

## The army leaves

On the first day of base morale of a nation that is Dormant, in one transaction (`leaveRun`):

- its bases go with their buildings, its divisions, reserves and ruins; every unit is sealed in the ledger as `desert`, origin `quit`, and every
  base and building at 0;
- its marches are cancelled, and nobody is warned of them any more; the hexes its divisions held are free, and the sieges they laid are lifted;
- its unit orders and refits are called off. Everything that had not come in is given back, as when a player calls them off, and waits in the
  record for the player to come back;
- its public summary has no bases any more, and its Military Power is worked out again;
- its designs, its research and its ledger's history stay;
- each of its wars is looked at in the next run, where it ends.

The army record then has no `div`, `rs`, `bm` or `mo`, and says what left: `lf` `{t, u: units, b: bases}`. The Cities page says so until the
nation founds a base again.

A nation woken before that day came loses its army on the day all the same: its record's last sleep (`n.dorm`) ended after the last day. What
it founded since it woke stays.

## Its wars

- **Dormant, or its army left with it since the war began:** the war is `void`, with no peace and no truce (`WAR_DUE`, [ca-wars.md](ca-wars.md)).
  The mark is `lf`, which the server alone writes. A record's own word for a sleep ends no war: anybody could write it into a save.
- **Dissolved:** `quitForget` ends each of its wars before its forces are deleted (`functions/index.js` `forget`): the war's document and due event
  go, and its channel says it is over.
- **Its enemies' divisions go home** (`halt`, `d.w` `gone`, [ca-ceasefires.md](ca-ceasefires.md)): marches against it turn round, sieges of its bases are
  lifted, and divisions leave its land. Land that has passed stays with whoever holds it. The same event follows when a nation of the war moved to
  another region or was founded again.
- A war that ended in a peace keeps its truce.

## Moving to another region

`moveHeld` runs in the save itself (`settleSave`, `functions/civic.js`), before anything is written, for a save that moves a nation. It refuses

| Code | When |
|---|---|
| `ca_move_war` | it is at war, with a player's nation (`caWars`) or a computer nation (its own record) |
| `ca_move_casus` | a casus belli it sent or received is open, or was given in to and is not carried out yet |
| `ca_move_away` | one of its divisions is away from its base, on a march or in the field |

A war or casus belli from before its army left with it holds nobody back. Convoys, sales and loans of units do not exist yet; the parts that
bring them add their own reason.

The World page says why instead of asking (`cquHeld`). A move the server refuses all the same is taken back on the page: the nation is as it was
before, and stays (`cquRefused`).

What becomes of the bases of a nation that moves away in peace is not decided here: they stay in the region it left, as before.

## In the Forbidden Reach

Nothing fades there, so a tester sees it with the scenario **Let my army fade** ([forbidden-reach.md](forbidden-reach.md) › 13): the army counts
as one of the stage they choose, for a day of the Reach (6 hours), and a day of its bases runs at once at every press. The army record says so
(`qt` `{s, x}`), which is read in the Reach alone. **I play it again** ends it.

## The record

In the army record, `caForces/{uid}`, which only its own nation reads:

| Field | What it is |
|---|---|
| `mo.q` | `{s, t, c, b?}`: the stage, since when, how many units deserted in all, and when somebody played again. It goes 3 days after that |
| `lf` | `{t, u, b}`: when the army left, and how many units and bases |
| `qt` | `{s, x}`: the scenario's stage, and until when |

On an order: `wt`, when a batch that waits is looked at next.

## Dark

Part `ca1`: the day, the orders, battles and wars are the resolver's, which runs nothing in a real region while the switch is off, and a move asks
nothing but the switches there. The page's parts ask `caHere('ca1')`.

## Config

`quit.loss`, in part ca1, in the portal ([citadel-ares-spec.md](citadel-ares-spec.md) › 6).

## Tests

- `test/ca-quit.test.mjs` (in `test:fx`): each stage on a fake Firestore; the army leaves; wars and dissolved nations; the move; dark; the scenario.
- `test/ca-quit-page.test.mjs` (in `test:fx`): what the page says, and a refused move taken back.
- `test/ca-quit-store.test.mjs` (in `test:admin`): the same on the emulators, with a save that moves a nation and a nation that is dissolved.
- `test/ca-quit-e2e.mjs` (`npm run test:ca-quit`), in a browser: the World page of a real region with the switch off and on, and the scenario in the
  Forbidden Reach.

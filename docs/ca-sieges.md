# Base sieges, and when a base falls

Operation Citadel Ares, part 1d (#832; ideas 48, 474 and 471 in the private design document). A military base is not taken by
one battle. An attack that wins its hex **besieges** it: the division stays on the hex, and the base has some hours for a
relief. Then the final storm meets the last stand. A base that falls leaves a ruin, which its owner may rebuild at half price.
Dark until Citadel Ares 1 goes live: it works in the Forbidden Reach alone.

Code:

- `functions/ca-siege-core.js`: the rules, pure: hours, prices, who goes where when a base falls, ruins.
- `functions/ca-siege-hold.js`: a siege as it is kept: begun, waiting, lifted, left by order.
- `functions/ca-siege-due.js`: the final storm and the base's fall, the resolver's kind `siege`
  ([ca-resolver.md](ca-resolver.md)).
- `functions/ca-siege.js`: the civic op `caRebuild`, and the Forbidden Reach's scenario.
- `functions/ca-march-due.js`: the battle on a base's hex, which begins a siege or ends it (`fightAt`, `fightKeep`).
- `game/parts/js/2026-12-26-ca-sieges.js`: what the page shows and asks. The divisions with no base are on the divisions
  section (`game/lazy/cadivs.js`).

## The numbers

| Number | Default | What |
|---|---|---|
| `siege.hours` | 2, 4, 6, 9, 12 | how long a siege is, by the base's level as it begins, on the region's clock (the Reach's runs 4 times as fast) |
| `siege.fort` | *set in the portal* | what the base adds to the defence of its own hex, by its level: on the ground bucket, with terrain and digging in. Nothing while it is unset |
| `siege.rest` | *set in the portal* | hours the divisions that were in a fallen base win no readiness back. None while it is unset |
| `siege.rebuild` | 0.5 | what rebuilding a ruin costs, as a share of a new base's price |

The odds a player sees before an attack ([ca-odds.md](ca-odds.md)) count `siege.fort` too, from the base's public level.
`siege.fort` and `siege.rest` never hold a battle up. Whatever shortens a siege later (heavy artillery, #874) never takes it
below 0.6 of its hours (`SIEGE_LEAST`).

## A siege begins

A division that wins the hex an enemy's base stands on, at war with its nation, besieges the base, whatever the war is for.

- The land does not pass yet (`ls: 'base'` on the march). Its place in the conquest cap stays taken while the siege is on.
- More divisions of the besieger may march to the hex and join it. They take no more places in the cap.
- The base works on as before: orders, refits, buildings and upgrades go on, and its divisions may march out. Only Muster
  Day's free move is refused (`ca_mv_siege`).
- Nobody deserts the base while it is under siege, however low its morale (#804, [docs/ca-upkeep.md](ca-upkeep.md)).
- The hex is defended as any held hex is ([ca-marches.md](ca-marches.md) › Holding the hex): by the divisions on it.

## What ends it

| How | `how` | What happens |
|---|---|---|
| **Relief:** a battle for the hex that the besieger loses | `relief` | The siege is over and every besieger goes home. When a third nation at war with the base's nation won it, its own siege begins, with all its hours |
| **Left:** its last division there is ordered home or marches on | `left` | The siege is over. While another division stays, it goes on |
| **Peace:** the war is over when the hours are up, or the base went with its nation | `peace` | No battle. The besiegers go home |
| **The storm is beaten** | `held` | The siege is over and every besieger goes home. Nobody holds the hex |
| **The storm wins** | `fell` | The base falls (below) |

### The final storm

When the hours are up the resolver fights one battle (`SIEGE_DUE`):

- **The storm** is the besieging division with the best chance, at no readiness point.
- **The last stand** is whichever of the base's divisions at home defends best, dug in and with `siege.fort`, rested or not. An alert that covers the base counts too ([ca-plan.md](ca-plan.md), #860).
  The Home Guard stands instead where it is stronger, and alone when nobody has played the nation for 35 days ([ca-quit.md](ca-quit.md), #851).
- It is a battle as any other: losses, wounded, experience, merit, the war's score. `caBattles/{id}.fs` names the base.
- While a number a battle needs is not set, the storm waits an hour, as an attack does.

## When a base falls

All in one transaction (`baseFall`), whether its owner is online or not:

- **Its divisions** go to the nearest other base with room, by number. With no room anywhere they have no base (`b: ''`):
  they are **at the capital**. One that is away stays where it is, and the time of its way home does not change.
- **Survivors of the last stand** have no readiness, and win none back for `siege.rest` hours. After that they do as any division does, at the capital too.
- **The battalions in its reserve** are lost, sealed in the ledger as `lose`. Nobody's crew is counted as killed for them.
- **Its open orders and refits** are called off. An order gives back what is not built, a refit what was paid for the units
  still there.
- **Its divisions' drills** are broken off, with nothing learned and no food back (#805, [docs/ca-drills.md](ca-drills.md)).
- **The base**, its buildings, its morale and an upgrade under way are gone, and so is its line in the public summary.
- **The land** passes to the winner where any hex won would (`landStays`): not in a raid, nor beyond a border war's hexes.
- **A ruin** is left in the owner's army record.

**A division at the capital** keeps its battalions and its commander. It cannot march, be disbanded, move units or
defend. It moves in by itself as soon as a base has room (`homesIn`): one founded, rebuilt or raised a level, or a
division disbanded.

## Ruins

`caForces/{uid}.ru[{base id}]`: `{c, k, w, nm, lv, t, by, mu?, py}`, read by its own nation alone. The latest 12 are kept. A
ruin keeps its name: no other base of the nation may take it.

**`civic({op: 'caRebuild', id, pay})`** raises one again: an Outpost on the same hex under the old name. It is a founding
([ca-bases.md](ca-bases.md)) with these differences:

- it costs `siege.rebuild` of what the nation's next base would cost now, each material rounded up;
- no starter division comes with it. The divisions at the capital move in, up to its room;
- it counts against the nation's bases as any other. Muster Day's base stays uncounted, but cannot be moved free again;
- refused while another nation's division holds the hex (`ca_ru_held`), or for a ruin that is not there (`ca_ru_none`).

The price is set aside in the saved record first (`n.cbe`), as a founding's is. The payments the fallen base took are kept with
the ruin (`py`), and then with the base raised on it, so none of them pays twice. The server seals it as a `base` entry, `o: 'caRebuild'`.

## In the records

| Where | What |
|---|---|
| `caHex/{region}_{hex}.sg` | `{o, b, nm, lv, t, end, due}`: the siege itself, server only |
| `caForces/{besieger}/mar/{id}` | `sg` `{nm, lv, t, end}` while it is on; `se` `{nm, t, how}` after |
| `caForces/{owner}/bas/{id}` | `sg` `{by, m, t, end, due}` while it is on; `sl` `{by, t, how}` after, when the base stands |
| `caForces/{owner}.ru` | the ruins |
| `caDue` | kind `siege`: `u` the besieger, `x` the base, `d` `{c, o}` its hex and nation |

Only the two nations can read anything of a siege. No new collection, rule or index came with it.

## What a player sees

- **The base's owner:** who besieges it and when the storm comes, on the base's card and the map's panel; a notice on the first
  page, a bell entry, and a ring with the time left on the World map.
- **The besieger:** the same time on the division's card, the ring, and a bell entry for how it ended.
- **Ruins:** under the bases on the Cities page, and on the map's panel at their hex, with Rebuild.
- **At the capital:** the divisions with no base, on the divisions section.
- A page that sees a siege is due asks the server at once (`caResolve`), once every 30 seconds at most.

## The scenario button

"Besiege and take a base" on the Forbidden Reach's Scenarios page ([forbidden-reach.md](forbidden-reach.md) › 13). The chosen
computer nation gets an Outpost, Camp Ember, on the hex of its land nearest to one of the tester's bases, and declares war
first if it has not. The tester's first division at home stands on that hex and besieges it for two minutes. That base (`scn`)
always falls, and its land stays the computer nation's. The bases computer nations founded themselves are besieged and stormed
like a player's ([ca-npc-armies.md](ca-npc-armies.md), #810).

## In a ceasefire

A siege between the two stands still while their ceasefire holds, and its final storm comes that much later. At a peace it is
lifted: [ca-ceasefires.md](ca-ceasefires.md) (#845).

## Tests

- `test/ca-siege.test.mjs` (in `test:fx`): each rule above, the resolver, the op, the scenario and the page's words.
- `test/ca-siege-e2e.mjs` (`npm run test:ca-siege`): both sides of a siege, a fall and a rebuilding in the browser.
- `test/ca-dark-e2e.mjs`: none of it in a real region while ca1 is off.

## Not here

- The reserve that joins a last stand (#804), allies' support and relief (#930), posts
  (#858), artillery (#874). What a siege can cost at most: [ca-caps.md](ca-caps.md) (#849).
- The push message and the letter. The pop-up of a final storm is in [ca-battle-report.md](ca-battle-report.md) (#834). Sieges in the balance simulation (#837).

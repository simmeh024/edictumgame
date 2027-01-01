# Losses, wounded and experience

Operation Citadel Ares, part 1d (#830; ideas 8, 88, 392, 465 and 473 in the private design document). What a battle costs
each side, what becomes of the crews, and what the battalions learn from it. The battle itself is in
[docs/ca-marches.md](ca-marches.md) › The battle at arrival.

Code:

- `functions/ca-loss-core.js`, the rules. It reads no database.
- `functions/ca-march-due.js` (`fightAt`), which applies them to both sides in the battle's own transaction.
- `functions/ca-crew-core.js` (`woundedAt`, `deadAt`, `deadAdd`, `poolOf`) and `functions/ca-div-core.js` (a battalion's
  `wh`, a division's `lc`), which the game runs too, from generated copies.
- `game/lazy/cadivs.js` and `game/lazy/cacrews.js`, the page.

## The loss curve (idea 465)

A side loses a share of its units, by the odds of the battle. Each share is a pair in the config: the first at even odds
or worse, the second at 90% or above, with a straight line between.

| Who | Config | At even odds | At 90% |
|---|---|---|---|
| The winner, by its own chance | `loss.win` | 3% | 1% |
| The loser, by the winner's chance | `loss.lose` | 8% | 15% |
| An attack on the Home Guard, by its own chance, whoever wins | `loss.guard` | 0.2% | 0.1% |

- The Home Guard itself loses nothing: it is worked out live from today's army.
- Where nobody defends there is no battle to speak of: no losses and no experience.
- **Self-defence** (#815) spares each battalion its own share, before the rounding (`sdRate`).

## Whole units

Losses are whole units. A division's losses are counted through its battalions one after the other, so each battalion
loses its own share rounded up or down, and the division its whole.

What is left over is not dropped: the division keeps it (`lc`, a part of one unit) and the next battle starts from it. So
a battalion of 4 and one of 400 pay the same share over a campaign, and an attack on the Home Guard, which costs a small
division less than one unit, is not free in the long run. A division starts at a half: its first battle rounds to the
nearest unit.

The winner always keeps at least one unit, because it holds the hex. A loser can lose its last. Its division then stays,
empty; destroyed divisions are #833's.

## The crews (idea 88)

Every soldier of a lost unit is either wounded or killed.

- `loss.wounded` (60%) of a lost unit's crew is **wounded**.
- A **Field Hospital** at the division's own base makes the dead fewer: 20 to 30% fewer by its level (`bb.save`,
  [docs/ca-base-buildings.md](ca-base-buildings.md)). It works for the attacker and for the defender.
- The wounded lie in their battalion for `loss.heal` (24 hours, on the region's clock) and are then healed. They don't
  count against the manpower pool, so they are free for new units at once.
- **The dead come off the manpower pool.** Half of their places fill again every `loss.refill` (12 days, on the region's
  clock), as the young come of age. The nation's population does not change ([docs/ca-manpower.md](ca-manpower.md)).

Healed and filled places are worked out from the clock when they are read. Nothing has to run for them.

## Experience (ideas 8, 392 and 473)

- **A battle gives** every battalion in it `exp.battle` (0.1 of a band) at even odds, on both sides. It scales with the
  risk: up to twice that against the odds, next to nothing in a sure win.
- **The loser** learns `exp.lost` of it (half). A battle against the **Home Guard** gives `exp.guard` (a quarter).
- The five bands are Green (OR-1), Trained (OR-3), Veteran (OR-5), Elite (OR-7) and Legendary (OR-9). Battles go past
  Veteran, to Legendary at most.
- **Replacements** average it by count, as built in #800 ([docs/ca-divisions.md](ca-divisions.md)).
- **Peacetime training stops at Veteran.** A drill gives a little experience to battalions below it (#805,
  [docs/ca-drills.md](ca-drills.md)); beyond Veteran only battles do.
- **Heavy losses cost experience.** When a battle takes a battalion below half of the most units it has held (`pk`), it
  loses a band; at a quarter another, and so on. The battle's own gain comes on top.

## The records

All written by the server alone, in the battle's transaction.

| Where | Field | What it is |
|---|---|---|
| a battalion, `caForces/{uid}` `div.{id}.s[]` | `x`, `u`, `wc` | experience, units, wounded crew |
| | `wh` | until when the wounded lie |
| a division, `div.{id}` | `lc` | the part of a unit it still owes, 0 to 1; none is a half |
| the army record | `kd` | the dead still missing from the pool, `{n, t, h}`: how many at time `t`, half as many every `h` ms |
| the attacker's march, `mar/{id}` | `lu`, `lk`, `lw`, `xg` | units lost, soldiers killed and wounded, experience gained |
| `caBattles/{id}`, admins only | `lost`, `men`, `xp` | each side's units lost by battalion (`i` its slot), its killed and wounded, its experience |

The losses are sealed in both ledgers as before (`lossesSeal`). A loss names its battalion (`i`), so two battalions of one
model and mark each lose their own.

## On the page

On the Cities page, on a division's card:

- a battalion's band and its way to the next: "Trained (OR-3), 23% of the way to Veteran";
- its wounded, until they are healed;
- while the division is in the field, its last battle: won or lost, at what chance, the units lost, the wounded and the
  killed, and the experience gained.

"Soldiers and manpower" says how many soldiers killed in battle are missing from the pool. The defender sees its units,
wounded and experience change; its report of the battle is in
[ca-battle-report.md](ca-battle-report.md).

## The balance simulation

`tools/ca-balance.mjs --check` fights a **campaign**: 28 hexes (a full conquest cap, `CONQ_BASE`) won in open country
against a quit nation no larger than the attacker, which only its Home Guard defends. The division pays its losses, keeps
its remainder and learns as it goes. The promise: it costs at most 10% of the division's units on average, and never more
than 15% (`BALANCE.campaign`). CI runs it, and the portal refuses numbers that break it.

A quit nation is defended by its Home Guard alone from Unrest on, 35 days without its player ([ca-quit.md](ca-quit.md), #851). Until
then its divisions still defend, and a battle against them costs what any battle does.

## Config

All in part ca1, in [docs/citadel-ares-spec.md](citadel-ares-spec.md) › 6, every one with a default: `loss.win`, `loss.lose`, `loss.guard`, `loss.wounded`, `loss.heal`, `loss.refill`, `exp.battle`, `exp.lost`,
`exp.guard`. A number that cannot be read puts the battle off, as any of the battle's numbers does.

## Dark

Battles are fought by the resolver alone, which refuses a real region while `ca1` is off. So losses exist only in the
Forbidden Reach until the switch.

## Tests

- `test/ca-losses.test.mjs` (in `test:fx`): the curve; whole units and what is carried, 100 battles for a division of 4 and
  one of 400; self-defence; crews and the Field Hospital; experience and the bands; healing and the pool; both sides in the
  resolver, the defender offline; a second battle on top of the first; the page's words.
- `test/ca-balance.test.mjs`: the campaign's promise, and that dearer losses fail it.
- `test/ca-march-store.test.mjs` (in `test:admin`): the wounded, the dead and the experience on the emulators.
- `test/ca-hold-e2e.mjs`: a battle in the browser, and the card after it.

## Not here

- The most a nation loses in a day, and the units battered instead of destroyed: [ca-caps.md](ca-caps.md) (#849). Destroyed divisions: #833. Sieges and mass battles in the
  simulation: #837. What a base that falls takes with it: [ca-sieges.md](ca-sieges.md).
- The battle pop-up: [ca-battle-report.md](ca-battle-report.md). "While you were away": #835.

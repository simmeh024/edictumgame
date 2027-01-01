# The battle formula of Citadel Ares (#788)

`functions/ca-battle.js` is the battle formula of Operation Citadel Ares, written before anything fights with it. It is
one pure module: it imports nothing and reads no clock and no dice, so the same battle with the same numbers gives the
same odds wherever it runs. The referee imports it; the game runs the very same file as its lazy page `cabattle`.

The resolver fights every battle at arrival with it (#828, [docs/ca-marches.md](ca-marches.md) › The battle at arrival),
in the Forbidden Reach until the go-live switch. The odds panel will show its buckets.

## How a battle is scored

Each side is scored battalion by battalion, and the battalions' scores are added. For one battalion:

    count × base rating × forces × (1 + counter) × terrain by branch × slowdowns

- **Base rating:** the model's tier's rating, raised by its sections (every section's bonus added, Gold-Plated
  Specifications among them), never by more than the sections' cap.
- **Forces:** experience × morale × role, at most the forces cap.
- **Counter:** the battalion's row of the counter table (against infantry, tanks, artillery, ships and planes), weighed by
  the other side's strength by branch on the base rating. A tank battalion against a defence that is half infantry and
  half artillery gets half of each counter. A counter below 0 is a weakness, and the model's self-defence level shrinks
  it (`counterOf`; `section.weak`, #815, [docs/ca-sections.md](ca-sections.md)). A counter above 0 is not touched.
- **Terrain by branch:** the battalion's own factor on lowland, hills or mountains, times its factor in forest. A factor
  above 1 (artillery on hills) counts as it is; one below 1 is a slowdown.
- **Slowdowns:** terrain below 1, being out of supply (counted once, whatever the cause), the battalion's own (battered)
  and its side's (bombed), multiplied together, and never below the slowdown floor.

Then each side as a whole:

    attack  = battalions × (1 + situation) × (1 + support)
    defence = battalions × (1 + ground) × terrain × (1 + situation) × (1 + support)

- **Situation** (surprise, combined attack, Prepare, weather, shore bombardment, counter-attack) and **support** (air,
  artillery, ships, and since #808 the nation's Staff HQ, [ca-bld-move.md](ca-bld-move.md)) are each added together, not multiplied, and capped. **Ground** (base, dig-in, interception, alert,
  posts, Orbital Defence) is the defender's alone, capped, and counts before terrain. A bonus is 0 or more: what slows a
  side is a slowdown.
- **Terrain** stays as today: hills ×1.25 and mountains ×1.92 for the defender, the advantage halved by the attacker's
  Mountain Troops, none at sea (the game's `TERR_DEF`; a test keeps them equal).
- **The odds** are attack ÷ (attack + defence), between the config's lowest and highest (5% and 95%).

Who fights where: on land, infantry, tanks, artillery and planes; a fleet helps a land battle only through shore
bombardment, a situation bonus. At sea, ships and planes, and terrain does not count. A battalion that cannot fight there,
or is not a battalion at all, is left out and named with the reason. A nation nobody has played for 35 days is defended by its Home Guard
alone ([ca-quit.md](ca-quit.md), #851).

Helpers for what later parts add to the buckets: `airBonus(share, cfg)` (air superiority's support bonus once a side holds
enough of the air) and `bombCut(effect, cfg)` (the slowdown bombing puts on a defence).

## Its numbers

Every number the formula uses is an entry of the server config (`functions/ca-config.json`, part `ca1`, issue 788;
[docs/ca-config.md](ca-config.md)): the odds' limits, the four caps, the slowdown floor, the supply penalty, the sections'
cap, the tier table, air superiority, bombing, the counter table (one row per branch) and terrain by branch (one row per
branch that fights on land). `CFG_KEYS` lists them. One more is optional: `section.weak` (`WEAK_KEY`), without which
self-defence shrinks no weakness.

This repository is public, so only the numbers already public have a default here: the odds' 5% and 95%. Every other value
is set in the portal (**Numbers › Citadel Ares numbers**). Until all of them have a value, the formula refuses to run
(`cfgGaps`; `cfgFrom(get).missing` lists the keys).

**The tier promise** (idea 464): a fully upgraded model never matches a fresh model of the next tier, on the base rating.
The portal refuses to save a tier table and sections' cap that would break it, naming the tiers (`cfgProblems`; the
config's checks across numbers). It also refuses a lowest chance that is not below the highest.

## Using it

On the server:

```js
import { cfgFrom, battle } from './ca-battle.js';
import { caCfgLoad } from './ca-config.js';
const conf = await caCfgLoad();
const { cfg, missing } = cfgFrom(k => conf.vals[k]);  // missing: keys with no value yet
const r = battle(attacker, defender, { terrain: 'mountains', forest: false }, cfg);
r.p;                 // the attacker's chance, within the odds' limits
r.sides.att.units;   // each battalion: its score s, base rating r, forces f, counter c, liking up, slowdowns slow
r.sides.def.ground;  // a bucket: its sum, what was used (at most the cap), and the cap
```

A side is `{ units: [{ branch, tier, count, sections, sd, exp, morale, role, slow }], situation, support, ground,
outOfSupply, slow, mountainTroops }`. `sections` is the sum of the model's section bonuses and `sd` its self-defence
level (0 to 5, none: 0); `exp`, `morale` and `role` are factors
around 1; `slow` lists slowdowns, each a factor below 1.

In the game, `caBattle()` is the module once its file has arrived, or `null`: always `null` where Citadel Ares 1 is off,
and then nothing is fetched. `caBattleCfg()` is `{ cfg, missing }` from the numbers the page follows (`caCfg`).

## The balance simulation

`functions/ca-balance.js` (#795, ideas 112, 320 and 463) fights 1,000 battles between the economy sheet's five typical
nations with this formula, and then the tier ladder of every branch: one on one, equal numbers, open ground. Its fully
upgraded model is what the Design Bureau's upgrades make of one (#815): every section at gold, self-defence too. Every
battle must keep the promises the specification lists (docs/citadel-ares-spec.md › 7): the odds' limits, each cap and
the slowdown floor, no side above what full buckets give, more units and a higher tier never hurting, the tier promise,
and each step of the ladder between its thresholds (`BALANCE`). A seeded generator fights the same battles wherever it
runs.

- **In CI** it fights with stand-in numbers (`STAND_IN` in `tools/ca-balance.mjs`), since the game's own are only in the
  portal: the step "Citadel Ares balance simulation" runs `node tools/ca-balance.mjs --check`, and `test:fx` runs
  `test/ca-balance.test.mjs`. A change to the formula that breaks a promise fails there.
- **In the portal** each save re-fights it with the numbers it would make, and a set that breaks a promise is refused,
  naming it (docs/ca-config.md › Checks across numbers). So the game's own numbers cannot drift from the promises.
- **On a private file**: `node tools/ca-balance.mjs --values <file>` runs it on a JSON object or a Markdown table of
  numbers (rows `| battle.cap.forces | 1.5 |`), prints the report and writes nothing.

The typical nations (`functions/ca-typical.json`) are written by `node tools/ca-balance.mjs` from the economy sheet's
figures and the game's own army formula (`armyRaw`, read from the game's source), at middle settings. Each brings one
division as Muster Day deals it. `--check` fails while the file is not current. It also fights a full-cap campaign
against a quit nation's Home Guard (#830, [docs/ca-losses.md](ca-losses.md)): 10% of the division's units at most on
average, never more than 15%. Sieges and battles between divisions come later: #837 extends the simulation to whole battles.

## One file for the game and the referee

`game/lazy/cabattle.js` is written from `functions/ca-battle.js` by `node tools/ca-battle-lazy.mjs`: the module with its
`export` keywords taken off, inside the function a lazy page registers ([docs/game-source.md](game-source.md) › Lazy
pages), returning the module's exports. Never edit it by hand. After changing the module, run the tool;
`test/ca-battle.test.mjs` fails while the file is not current, and checks that both give the same odds on 300 battles.
The module may only use `export const`, `let` or `function`, and import nothing.

## Tests

- `test/ca-battle.test.mjs` (`test:fx`): with made-up numbers, never the design's, each bucket's cap, the odds' limits,
  the counter table, terrain by branch and the slowdown floor, who fights where, the tier promise (also on 400 random
  tables), purity, the game's copy, and the game asking for it only where Citadel Ares 1 is on.
- `test/ca-balance.test.mjs` (`test:fx`): the balance simulation with the stand-in numbers, its thresholds from the
  specification, a broken ratio and broken formulas failing, the portal's check and the typical nations.
- `test/ca-config-admin.test.mjs` (`test:admin`): the portal refuses a set that breaks the tier promise or a balance
  promise and writes nothing; a problem the stored numbers already had does not stop an unrelated change.
- `ca-dark` browser suite: a real region never fetches the formula; with Citadel Ares 1 on, the page fetches it and reads
  its numbers from the config.

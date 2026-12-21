# Marches

Operation Citadel Ares, part 1d (#825; ideas 139, 140, 141, 435, 470 and 493 in the private design document). Code:
`functions/ca-march-core.js` (the rules, which the game runs too), `functions/ca-march.js` (the server) and
`functions/ca-march-due.js` (the resolver's handlers).

An attack is a march. A division leaves its base, travels along a route hex by hex, and the battle is fought when it
arrives. This part builds the march itself: its route, its speed, the time it reaches each hex, and the time left worked
out again when the ground changes on the way. The rest comes with the parts after it:

| What | Issue |
|---|---|
| Picking a division for a hex, with its travel time | #826 (1d-02) |
| Departure: the op that sets a march out, its readiness point, the conquest cap, where a march may pass, recall | #827 (1d-03) |
| The battle at arrival | #828 (1d-04) |
| Holding the hex, and supply by range | #831 (1d-07) |
| The march on the map | #836 (1d-12) |
| Friendly land and granted passage | #925 (1d-15) |

## Speed

A division marches at the pace of its **slowest unit**. Each unit's speed comes from its branch and tier, in hexes an hour.
The config gives the speeds for tiers I, V and X. The tiers between lie on a straight line.

| Branch | Tier I | Tier V | Tier X | Config |
|---|---|---|---|---|
| Infantry | 2 | 4 | 8 | `march.speed.infantry` |
| Artillery | 2 | 5 | 10 | `march.speed.artillery` |
| Tanks | 3 | 6 | 12 | `march.speed.tanks` |

For example, a tier I tank division 12 hexes from its target arrives in 4 hours, and a tier X one in 1 hour.

The tracks and the engine will add 5% a level once the Design Bureau's sections raise them (#815). Readiness grades add
nothing to speed yet.

## The ground

Each leg of the march takes the time of the hex it enters. The ground of each hex is one letter:

| Letter | Ground | Speed |
|---|---|---|
| `o` | your own land | ×1.5 by its roads (`march.road`); ×2 by rail with Rapid Mobilisation (`march.rail`) |
| `f` | a friendly nation's land (#925) | ×1.5, by its roads |
| `t` | a sea tunnel of yours, under the water | ×1.5, and no sea crossing |
| `e` | enemy land | ×1 |
| `h` | a hex held in the field (#831) | ×1 |
| `s` | shallow sea | ×1 |

**Water, until the navy comes (part 2).**

- A march crosses shallow sea only, never deep sea.
- It crosses at most `march.sea` hexes of shallow sea in a row (3, as an attack reaches across water today).
- A march that crossed water fights with today's sea-crossing penalty: 25% less strength, or none with a navy. The march
  records that it crossed (`sea`), and the battle (#828) applies the penalty.
- A sea tunnel the nation takes part in counts as a road under the water, whether its partner is a friend or an enemy:
  a shared tunnel closes only to enemies (idea 459).

**Whose land a hex is** is the game's to say. The game works it out from every nation's record (`territory()`), and the
server has no such map. So the server checks what it can read for itself, as it does for a military base:

- each hex is on the region's grid, next to the one before;
- the route starts at the division's base and ends on land;
- land is land and sea is sea, from the region's own map;
- the tunnels are the nation's own;
- the route is at most `march.max` hexes long (120).

It takes the rest from the game.

- Land made from shallow sea (reclaimed, by any nation) is taken as land.
- On deep sea, only the nation's own made land counts as land.

## Times, on the region clock

A march stores the time it reaches each hex. The Forbidden Reach's clock runs four times as fast (`regionMs`), so the same
march takes a quarter of the time there.

## When the ground changes

The ground can change on the way: a post, a crater, a flood, a hex changing hands. When it does, the resolver works out
the time left again (`marchAgain`):

- the hexes behind keep their times;
- the leg under way keeps the share of it already done;
- the rest is timed on the new ground;
- the march's arrival moves to the new time.

A feature that changes the ground calls `groundAdd` in its own transaction. That adds a due event of kind `ground`, at
once, with the hexes and their new letters (1 to 30). The resolver handles it in its turn, among the arrivals:

1. It asks for the region's arrivals whose routes cross any of those hexes. Each arrival's event carries its route
   (`d.h`), and the index `MARCH_INDEX` serves the question. It reads at most 200 of them.
2. It reads each one's march.
3. It works out the time left of each march still on its way.

In one run:

- An arrival due in the same run keeps its time: it arrives as it was timed.
- An arrival worked out again is never set before the run's own time, so a run never meets an event earlier than one it
  has handled.
- Two changes in one run both count. The second is worked out on the times the first gave (`ctx.state`).

No feature changes the ground yet. The battles (#828), holding a hex (#831) and the posts (1f) will.

## Where it lives

In the database of whoever calls (`functions/db.js`). A Forbidden Reach test nation's marches are in the Reach's own database.

| Document | Holds | Read by | Written by |
|---|---|---|---|
| `caForces/{uid}/mar/{id}` | the march | that nation alone | the server |
| `caDue/{id}`, kind `arrive` | its arrival: `{reg, k, at, dep, t, u, x, d: {h}}` | nobody (admins) | the server |
| `caDue/{id}`, kind `ground` | a change of the ground: `{…, d: {g: {hex: letter}}}` | nobody (admins) | the server |

A march's fields:

| Field | What |
|---|---|
| `div`, `b` | the division marching, and its base |
| `h` | the route: the hexes from the base's to the target |
| `g` | the ground of each hex, one letter each |
| `at` | when it reaches each hex; `at[0]` is when it set out (`dep`), the last when it arrives (`end`) |
| `sp`, `m` | its pace in hexes an hour, and the model of its slowest unit |
| `rp`, `rd`, `rl` | it had Rapid Mobilisation; the road and rail values it set out with, so a change of the config never retimes a march on its way |
| `sea` | it crosses water (the sea-crossing penalty, #828) |
| `due` | its arrival's due event |
| `st` | `go` on its way, `in` arrived (`ar`: when) |
| `cv`, `rt` | the config's version it set out with; how many times the ground has retimed it |
| `v`, `t`, `reg` | the forces' own (`functions/ca-forces.js`) |

**The map.** The server checks a route against the region's land (`ca-base-land.json`) and its shallow sea
(`ca-march-sea.json`). `tools/build-civic.mjs` writes both from the game's own map generator, and CI checks they are
current (`node tools/build-civic.mjs --check`). The shallow sea is read on the first march only (about 650 KB for every
region).

## The gate

Everything is refused (`ca_off`) outside the Forbidden Reach while `ca1` is off:

- `marchStart` writes through the forces (`forcesSet`) and the resolver (`dueAdd`), and both refuse it;
- `groundAdd` adds through the resolver;
- the handlers run only in the resolver, which refuses a run.

There is no new callable op, so the gate's registries are unchanged. #827's op will be registered under `ca1`.

## For a builder

**Setting a march out**, in #827's op, after the transaction's reads:

```js
import { marchStart, marchTunnels, regionMap } from './ca-march.js';
import { marchCfg } from './ca-march-core.js';
import { madeLand } from './ca-bases.js';
// reads: the army record, the division's base, the saved record (Rapid Mobilisation, made land), the tunnels
const tunnels = await marchTunnels(tx, db, uid, now);
// … then, after every read:
const m = marchStart(tx, db, { uid, reg, parts, div, army, base, h, g, rapid, cfg: marchCfg(k => caCfgGet(cfg, k)),
  map: regionMap(reg), made: madeLand(saved), tunnels, now, cv });
```

**The route** comes from the page: `marchRoute({from, to, cols, rows, groundOf, p, cfg, scale})` gives the fastest one, by
time, the same every time. `groundOf(c)` gives each hex's letter, or `''` where a march may not pass (#827 says where).

**The ground changing**, in your transaction or batch: `groundAdd(w, db, { reg, parts, g: { [hex]: letter }, now })`.

**The game's copy.** The game has the same rules: `game/lazy/camarchcore.js`, written from `functions/ca-march-core.js`
with each model's branch and tier. After changing either file, run `node tools/ca-march-lazy.mjs`. The game lends it
nothing (`LZ_API.camarchcore`, `game/parts/js/2026-12-21-ca-marches.js`), and no page asks for it yet.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A march set out | the caller's, plus one query for its tunnels | 2: the march and its arrival |
| A march arriving | 1: the march, beside the run's own | 1: the march, beside the run's own |
| A change of the ground | 1 query, plus 1 for each march whose route crosses it (at most 200) | 2 for each march retimed: the march and its arrival |

## Tests

- `test/ca-march.test.mjs` (in `test:fx`):
  - speeds by branch and tier, and the slowest unit's pace;
  - the ground's speeds, and the design's example (4 hours, and 1 at tier X);
  - times on the region clock;
  - the grid, against the game's own `genGeom`;
  - every refusal of a route: water, made land, tunnels;
  - the fastest route, by road where it pays;
  - the time left worked out again, with a property test over 400 random marches;
  - in the resolver, on a stand-in database: a march retimed and arriving at the new time; the other march untouched;
    one question by the hexes; an arrival in the same run left alone; two changes in one run; a bad change dropped;
  - the tunnels;
  - the gate;
  - the config's entries;
  - the game's copy current and equal to the server's;
  - the build's shallow sea.
- `test/ca-march-store.test.mjs` (in `test:admin`), on the emulators:
  - in the Reach's own database: a march set out, the ground changed ahead of it, the march retimed through the index's
    question, the other march untouched, and both arriving at their times;
  - an arrival left over refused;
  - a real region refused while `ca1` is off and taken once it is on, in `(default)` alone.
